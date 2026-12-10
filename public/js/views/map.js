import { esc, loc } from '../util.js';
import { loadCities, defaultCity, loadCityFile } from '../data.js';
import { myRoute } from '../lib/store.js';
import * as offline from '../lib/offlinemap.js';
import { photo, placeThumb } from '../lib/ui.js';

const vendor = (p) => new URL(`../../vendor/${p}`, import.meta.url).href;

function loadScript(src, globalName) {
  if (window[globalName]) return Promise.resolve(window[globalName]);
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.async = false; // download in parallel, but run in the order they were added (Leaflet before its plugins)
    s.onload = () => resolve(window[globalName]);
    s.onerror = () => reject(new Error(`failed to load ${src}`));
    document.head.appendChild(s);
  });
}

function loadCss(href) {
  if (document.querySelector(`link[href="${href}"]`)) return Promise.resolve();
  return new Promise((resolve) => {
    const l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = href;
    l.onload = resolve;
    l.onerror = resolve; // a missing stylesheet must not block the map script
    document.head.appendChild(l);
  });
}

const isDark = () => document.documentElement.dataset.themeResolved === 'dark';

export async function render(el, route, { lang, t, stale }) {
  const cityId = await defaultCity();
  const cities = await loadCities();
  const city = cities.cities.find((c) => c.id === cityId);
  const places = await loadCityFile(cityId, 'places');
  if (stale()) return;
  const qs = new URLSearchParams((location.hash.split('?')[1]) || '');
  const focusId = qs.get('place');
  const showMine = qs.get('mine') === '1';

  el.innerHTML = `
    <h1>${esc(t('map.title'))}</h1>
    <div id="map" role="application" aria-label="${esc(t('map.title'))}"></div>
    <p class="foot" id="map-attr">${esc(t('map.attribution'))}</p>
    <section class="card" aria-labelledby="om-h"${offline.isNative() || !city.pmtiles ? ' hidden' : ''}>
      <h2 id="om-h" style="margin-top:0">${esc(t('map.offline.title'))}</h2>
      <p id="om-text">${esc(t('map.offline.desc'))}</p>
      <progress id="om-progress" max="100" value="0" hidden aria-label="${esc(t('map.offline.title'))}"></progress>
      <p class="foot" id="om-status" role="status"></p>
      <div class="actions"><button type="button" class="btn" id="om-btn">${esc(t('map.offline.download'))}</button></div>
    </section>
    <p class="note" id="map-note" hidden></p>
    <h2>${esc(t('map.list'))}</h2>
    ${places.map((p) => `<a class="card" href="#/place/${esc(p.id)}"><h3>${esc(loc(p.name, lang))}</h3></a>`).join('')}`;

  const $ = (s) => el.querySelector(s);
  let map = null;
  let alive = true;
  // Let the page paint first, then fetch the heavy map libraries in parallel (they run in order).
  await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
  const libs = Promise.all([loadScript(vendor('leaflet/leaflet.js'), 'L'), loadCss(vendor('leaflet/leaflet.css'))]);
  const vec = city.pmtiles ? Promise.all([loadScript(vendor('pmtiles/pmtiles.js'), 'pmtiles'), loadScript(vendor('protomaps-leaflet/protomaps-leaflet.js'), 'protomapsL')]) : null;
  libs.catch(() => {});
  vec?.catch(() => {});

  // Offline map controls
  const btn = $('#om-btn');
  const status = $('#om-status');
  const bar = $('#om-progress');
  async function refreshUi(keepMessage = false) {
    const saved = await offline.isDownloaded();
    if (!alive) return;
    btn.textContent = t(saved ? 'map.offline.remove' : 'map.offline.download');
    btn.classList.toggle('secondary', saved);
    if (saved) status.textContent = t('map.offline.saved', { size: offline.formatMB(await offline.savedSize(), lang) });
    else if (!keepMessage) status.textContent = '';
  }
  btn.addEventListener('click', async () => {
    btn.disabled = true;
    if (await offline.isDownloaded()) { await offline.remove(); btn.disabled = false; refreshUi(); return; }
    bar.hidden = false;
    status.textContent = t('map.offline.downloading');
    let failed = false;
    try {
      await offline.download((got, total) => { if (total) bar.value = Math.round((got / total) * 100); else bar.removeAttribute('value'); });
      status.textContent = t('map.offline.done');
    } catch (e) {
      console.warn(e);
      failed = true;
      status.textContent = t('map.offline.failed');
    }
    bar.hidden = true;
    btn.disabled = false;
    if (alive) setTimeout(() => refreshUi(failed), 600);
  });
  refreshUi();



  try {
    const [L] = await libs;
    if (stale()) { alive = false; return () => {}; }
    const [min, max] = [city.bounds[0], city.bounds[1]];
    map = L.map('map', { zoomControl: true, zoomAnimation: false, fadeAnimation: false, markerZoomAnimation: false, minZoom: 8, maxZoom: 18, maxBounds: [[min[0] - 0.3, min[1] - 0.3], [max[0] + 0.3, max[1] + 0.3]] })
      .setView(city.center, city.zoom ?? 11, { animate: false });

    let baseOk = false;
    if (city.pmtiles) try {
      const [pm, pl] = await vec;
      const archive = (await offline.offlineArchive(pm.PMTiles)) || new pm.PMTiles(offline.MAP_URL);
      await archive.getHeader(); // fails (404 / network) if the archive is unreachable
      pl.leafletLayer({ url: archive, flavor: isDark() ? 'dark' : 'light', lang, maxDataZoom: 14, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, <a href="https://protomaps.com">Protomaps</a>' }).addTo(map);
      baseOk = true;
    } catch (e) {
      console.warn('vector map unavailable, using raster tiles', e);
    }
    if (!baseOk) {
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' }).addTo(map);
      const note = $('#map-note'); note.hidden = false; note.textContent = t('map.tiles_note');
    }

    const markers = new Map();
    const mapped = places.filter((p) => p.coords);
    for (const p of mapped) {
      // A CSS pin (no image files): a 44px touch target and no separate shadow image.
      const m = L.marker(p.coords, { title: loc(p.name, lang), icon: L.divIcon({ className: 'pin', html: '<span></span>', iconSize: [44, 44], iconAnchor: [22, 40], popupAnchor: [0, -34] }) }).addTo(map);
      m.getElement()?.setAttribute('aria-label', loc(p.name, lang));
      m.bindPopup(`<a class="mpop" href="#/place/${esc(p.id)}">${photo(placeThumb(p.id), '', p.category, 'mpop-ph')}<strong>${esc(loc(p.name, lang))}</strong></a>`);
      markers.set(p.id, m);
    }
    const mine = showMine ? myRoute().map((id) => mapped.find((p) => p.id === id)).filter(Boolean) : [];
    if (mine.length) {
      L.polyline(mine.map((p) => p.coords), { color: '#b3261e', weight: 4, dashArray: '8 6' }).addTo(map);
      map.fitBounds(mine.map((p) => p.coords), { padding: [30, 30], animate: false, maxZoom: 15 });
    } else if (focusId && markers.has(focusId)) {
      map.setView(mapped.find((p) => p.id === focusId).coords, 15, { animate: false });
      markers.get(focusId).openPopup();
    } else {
      map.fitBounds(mapped.map((p) => p.coords), { padding: [24, 24], animate: false });
    }
  } catch (e) {
    console.warn(e);
  }

  return () => { alive = false; if (map) { map.stop(); map.remove(); map = null; } };
}
