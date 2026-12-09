import { esc, loc } from '../util.js';
import { loadCities, defaultCity, loadCityFile } from '../data.js';
import { myRoute } from '../lib/store.js';

const LEAFLET_JS = new URL('../../vendor/leaflet/leaflet.js', import.meta.url).href;

function loadLeaflet() {
  if (window.L) return Promise.resolve(window.L);
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = LEAFLET_JS;
    s.onload = () => resolve(window.L);
    s.onerror = () => reject(new Error('leaflet failed to load'));
    document.head.appendChild(s);
  });
}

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
    <p class="note">${esc(t('map.tiles_note'))}</p>
    <div id="map" role="application" aria-label="${esc(t('map.title'))}"></div>
    <p class="foot">${esc(t('map.attribution'))}</p>
    <h2>${esc(t('map.list'))}</h2>
    ${places.map((p) => `<a class="card" href="#/place/${esc(p.id)}"><h3>${esc(loc(p.name, lang))}</h3></a>`).join('')}`;

  let map;
  try {
    const L = await loadLeaflet();
    map = L.map('map', { zoomControl: true, zoomAnimation: false, fadeAnimation: false, markerZoomAnimation: false }).setView(city.center, 11, { animate: false });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);
    const markers = new Map();
    const mapped = places.filter((p) => p.coords);
    for (const p of mapped) {
      const m = L.marker(p.coords, { title: loc(p.name, lang), alt: loc(p.name, lang) }).addTo(map);
      m.bindPopup(`<a href="#/place/${esc(p.id)}"><strong>${esc(loc(p.name, lang))}</strong></a>`);
      markers.set(p.id, m);
    }
    const pts = mapped.map((p) => p.coords);
    const mine = showMine ? myRoute().map((id) => mapped.find((p) => p.id === id)).filter(Boolean) : [];
    if (mine.length) {
      L.polyline(mine.map((p) => p.coords), { color: '#b3261e', weight: 4, dashArray: '8 6' }).addTo(map);
      map.fitBounds(mine.map((p) => p.coords), { padding: [30, 30], animate: false, maxZoom: 15 });
    } else if (focusId && markers.has(focusId)) {
      const f = mapped.find((p) => p.id === focusId);
      map.setView(f.coords, 15, { animate: false });
      markers.get(focusId).openPopup();
    } else map.fitBounds(pts, { padding: [24, 24], animate: false });
  } catch (e) {
    console.warn(e);
  }
  return () => { if (map) { map.stop(); map.remove(); map = null; } };
}
