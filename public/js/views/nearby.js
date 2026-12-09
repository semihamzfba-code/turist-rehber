import { esc, loc } from '../util.js';
import { loadCities, defaultCity, loadCityFile } from '../data.js';
import { byDistance, formatKm } from '../lib/geo.js';

export async function render(el, _route, { lang, t, stale }) {
  const cityId = await defaultCity();
  const city = (await loadCities()).cities.find((c) => c.id === cityId);
  const places = await loadCityFile(cityId, 'places');
  if (stale()) return;
  const mapped = places.filter((p) => p.coords);
  let origin = { coords: city.center, kind: 'centre' };

  el.innerHTML = `
    <h1>${esc(t('nearby.title'))}</h1>
    <p class="lead">${esc(t('nearby.desc'))}</p>
    <div class="form">
      <button type="button" class="btn" id="loc-btn">${esc(t('nearby.use_location'))}</button>
      <label for="origin-select">${esc(t('nearby.or_pick'))}</label>
      <select id="origin-select"><option value="__centre">${esc(t('nearby.centre'))}</option>
        ${mapped.map((p) => `<option value="${esc(p.id)}">${esc(loc(p.name, lang))}</option>`).join('')}</select>
    </div>
    <p class="note" id="loc-status" role="status"></p>
    <div id="list"></div>
    <p class="foot">${esc(t('nearby.note'))}</p>`;
  const $ = (s) => el.querySelector(s);

  function draw() {
    const label = origin.kind === 'gps' ? t('nearby.from_you') : origin.kind === 'place' ? t('nearby.from_place', { name: origin.name }) : t('nearby.from_centre');
    const rows = byDistance(places, origin.coords).filter((r) => origin.kind !== 'place' || r.place.id !== origin.id);
    $('#list').innerHTML = `<h2>${esc(label)}</h2>` + rows.map((r) => `<a class="card" href="#/place/${esc(r.place.id)}"><span class="badge">${esc(formatKm(r.km, lang))}</span><h3>${esc(loc(r.place.name, lang))}</h3></a>`).join('');
  }

  $('#origin-select').addEventListener('change', (e) => {
    const v = e.target.value;
    if (v === '__centre') origin = { coords: city.center, kind: 'centre' };
    else { const p = mapped.find((x) => x.id === v); origin = { coords: p.coords, kind: 'place', id: p.id, name: loc(p.name, lang) }; }
    $('#loc-status').textContent = '';
    draw();
  });
  $('#loc-btn').addEventListener('click', () => {
    const status = $('#loc-status');
    if (!('geolocation' in navigator)) { status.textContent = t('nearby.unavailable'); return; }
    status.textContent = t('nearby.locating');
    navigator.geolocation.getCurrentPosition((pos) => {
      origin = { coords: [pos.coords.latitude, pos.coords.longitude], kind: 'gps' };
      status.textContent = '';
      $('#origin-select').value = '__centre';
      draw();
    }, (err) => {
      status.textContent = err.code === 1 ? t('nearby.denied') : t('nearby.unavailable');
    }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 });
  });
  draw();
}
