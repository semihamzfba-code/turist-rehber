import { esc } from '../util.js';
import { icon } from '../lib/icons.js';
import { defaultCity, loadCities } from '../data.js';
import { getHotel, setHotel, clearHotel } from '../lib/hotel.js';
import { userPos } from '../lib/where.js';
import { haversineKm, formatKm } from '../lib/geo.js';
import { loadLeaflet } from '../lib/leaflet.js';
import { isSignedIn } from '../lib/supa.js';

const ROAD = 1.3; // straight line -> rough road distance

export async function render(el, _route, ctx) {
  return getHotel() ? show(el, ctx) : edit(el, ctx);
}

async function taxiEstimate(h, lang, t) {
  const city = await defaultCity();
  const data = await (await fetch(new URL('../data/taxi.json', import.meta.url))).json().catch(() => null);
  const tar = data?.tariffs?.[city] || {};
  const here = await userPos();
  const km = here ? haversineKm(here, [h.lat, h.lng]) * ROAD : null;
  if (km === null) return { text: t('hotel.taxi_nopos'), km: null };
  if (tar.open == null || tar.per_km == null) return { text: t('hotel.taxi_notariff', { km: formatKm(km, lang) }), km };
  const total = Math.max(tar.open + km * tar.per_km, tar.min || 0);
  return { text: t('hotel.taxi_est', { km: formatKm(km, lang), price: new Intl.NumberFormat(lang, { maximumFractionDigits: 0 }).format(Math.round(total)) }), km };
}

async function show(el, { lang, t, stale }) {
  const h = getHotel();
  el.innerHTML = `<a class="back" href="#/more">${icon('arrow-left')} ${esc(t('nav.more'))}</a><h1>${icon('building-2')} ${esc(t('hotel.title'))}</h1>
    <div class="card"><h2>${esc(h.name || t('hotel.my_hotel'))}</h2>${h.addr ? `<p>${esc(h.addr)}</p>` : ''}</div>
    <div class="stack">
      <a class="btn" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${h.lat},${h.lng}">${icon('navigation')}${esc(t('hotel.directions'))}</a>
      <button type="button" class="btn secondary" id="h-card">${icon('maximize')}${esc(t('hotel.show_taxi'))}</button>
    </div>
    <p class="foot" id="h-taxi">${esc(t('hotel.taxi_loading'))}</p>
    <p><a href="#/taxi">${esc(t('hotel.taxi_page'))}</a></p>
    <p><button type="button" class="btn secondary" id="h-edit">${icon('pencil')}${esc(t('hotel.change'))}</button> <button type="button" class="btn secondary" id="h-del">${icon('trash-2')}${esc(t('hotel.remove'))}</button></p>
    <p class="foot">${esc(isSignedIn() ? t('hotel.saved_member') : t('hotel.saved_device'))}</p>`;
  taxiEstimate(h, lang, t).then((r) => { if (!stale() && el.querySelector('#h-taxi')) el.querySelector('#h-taxi').textContent = r.text; });
  el.querySelector('#h-edit').addEventListener('click', () => edit(el, { lang, t, stale }));
  el.querySelector('#h-del').addEventListener('click', async () => { await clearHotel(); location.hash = '#/more'; });
  el.querySelector('#h-card').addEventListener('click', (e) => {
    const o = document.createElement('div');
    o.className = 'overlay'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', h.name);
    o.innerHTML = `<div class="sub" lang="tr">Lütfen beni bu otele götürür müsünüz?</div><div class="big" lang="tr">${esc(h.name || 'Otel')}</div>${h.addr ? `<div class="sub" lang="tr">${esc(h.addr)}</div>` : ''}<div class="sub" lang="tr">Taksimetreyi açın lütfen. Teşekkürler!</div>
      <a class="btn" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${h.lat},${h.lng}">${icon('map-pin')}Google Maps</a><button type="button" class="btn" id="o-x">${esc(t('phrases.close'))}</button>`;
    document.body.appendChild(o);
    const close = () => { o.remove(); e.target.closest('button')?.focus(); };
    o.querySelector('#o-x').addEventListener('click', close); o.querySelector('#o-x').focus();
  });
}

async function edit(el, { lang, t, stale }) {
  const cur = getHotel();
  const cities = await loadCities(); const city = await defaultCity();
  const center = cur ? [cur.lat, cur.lng] : cities.cities.find((c) => c.id === city).center;
  let pos = cur ? [cur.lat, cur.lng] : null;
  el.innerHTML = `<a class="back" href="${cur ? '#/hotel' : '#/more'}" id="h-back">${icon('arrow-left')} ${esc(t('hotel.title'))}</a><h1>${icon('building-2')} ${esc(t('hotel.save_title'))}</h1>
    <p class="lead">${esc(t('hotel.save_help'))}</p>
    <div class="form">
      <label for="h-name">${esc(t('hotel.name'))}</label><input id="h-name" maxlength="120" autocomplete="off" value="${esc(cur?.name || '')}">
      <label for="h-addr">${esc(t('hotel.addr'))}</label><input id="h-addr" maxlength="200" autocomplete="off" value="${esc(cur?.addr || '')}">
      <div class="stack"><button type="button" class="btn secondary" id="h-find">${icon('search')}${esc(t('hotel.find'))}</button>
      <button type="button" class="btn secondary" id="h-here">${icon('locate-fixed')}${esc(t('hotel.use_loc'))}</button></div>
      <p class="foot">${esc(t('hotel.geocode_note'))}</p>
    </div>
    <div id="h-map" class="hmap" role="application" aria-label="${esc(t('hotel.map_label'))}"></div>
    <p class="foot" id="h-msg" role="status">${esc(pos ? '' : t('hotel.tap_map'))}</p>
    <p><button type="button" class="btn" id="h-save">${esc(t('hotel.save'))}</button></p>`;
  let map = null; let marker = null; let Lx = null;
  const put = (ll, zoom) => { pos = [ll[0], ll[1]]; if (!map) return; if (marker) marker.setLatLng(ll); else marker = Lx.marker(ll).addTo(map); if (zoom) map.setView(ll, zoom); el.querySelector('#h-msg').textContent = ''; };
  loadLeaflet().then((L) => {
    if (stale() || !el.querySelector('#h-map')) return;
    Lx = L; map = L.map('h-map').setView(center, cur ? 16 : 12);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap contributors' }).addTo(map);
    if (pos) put(pos);
    map.on('click', (ev) => put([ev.latlng.lat, ev.latlng.lng]));
  }).catch(() => { el.querySelector('#h-map').textContent = t('hotel.map_failed'); });
  el.querySelector('#h-here').addEventListener('click', () => {
    navigator.geolocation?.getCurrentPosition((r) => put([r.coords.latitude, r.coords.longitude], 17), () => { el.querySelector('#h-msg').textContent = t('now.loc_denied'); }, { timeout: 10000, enableHighAccuracy: true });
  });
  el.querySelector('#h-find').addEventListener('click', async () => {
    const q = el.querySelector('#h-addr').value.trim() || el.querySelector('#h-name').value.trim();
    const msg = el.querySelector('#h-msg'); if (!q) { msg.textContent = t('hotel.type_addr'); return; }
    msg.textContent = t('hotel.searching');
    try {
      const cc = cities.cities.find((c) => c.id === city)?.bounds;
      const vb = cc ? `&viewbox=${cc[0][1]},${cc[1][0]},${cc[1][1]},${cc[0][0]}` : '';
      const r = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=tr${vb}&accept-language=tr&q=${encodeURIComponent(q)}`);
      const j = await r.json();
      if (!j.length) { msg.textContent = t('hotel.not_found'); return; }
      put([Number(j[0].lat), Number(j[0].lon)], 17); msg.textContent = t('hotel.found_check');
    } catch { msg.textContent = t('hotel.search_failed'); }
  });
  el.querySelector('#h-save').addEventListener('click', async () => {
    if (!pos) { el.querySelector('#h-msg').textContent = t('hotel.tap_map'); return; }
    await setHotel({ name: el.querySelector('#h-name').value, addr: el.querySelector('#h-addr').value, lat: pos[0], lng: pos[1] });
    if (location.hash === '#/hotel') show(el, { lang, t, stale }); else location.hash = '#/hotel';
  });
}
