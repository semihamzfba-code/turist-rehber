import { esc, loc } from '../util.js';
import { defaultCity, loadCityFile, loadCities, setCity } from '../data.js';

const TILES = [
  ['nearby', '📡', 'section.nearby', 'section.nearby.desc'],
  ['mine', '⭐', 'section.mine', 'section.mine.desc'],
  ['emergency', '🚨', 'section.emergency', 'section.emergency.desc'],
  ['places', '📍', 'nav.places', 'places.title'],
  ['map', '🗺️', 'nav.map', 'home.sub.map'],
  ['routes', '🧭', 'nav.routes', 'home.sub.routes'],
  ['practical', 'ℹ️', 'section.practical', 'section.practical.desc'],
  ['phrases', '💬', 'section.phrases', 'section.phrases.desc'],
  ['food', '🍽️', 'section.food', 'section.food.desc'],
  ['season', '🌤️', 'section.season', 'section.season.desc'],
  ['culture', '🤝', 'section.culture', 'section.culture.desc'],
  ['safety', '🛟', 'section.safety', 'section.safety.desc'],
  ['transport', '🚌', 'section.transport', 'section.transport.desc'],
  ['currency', '💱', 'section.currency', 'section.currency.desc'],
  ['tips', '🧾', 'section.tips', 'section.tips.desc'],
];

export async function render(el, _route, { lang, t, stale }) {
  const city = await defaultCity();
  const places = await loadCityFile(city, 'places');
  const cities = (await loadCities()).cities;
  if (stale()) return;
  const cur = cities.find((c) => c.id === city);
  const start = places.slice(0, 3);
  el.innerHTML = `
    <section class="hero"><h1>${esc(loc(cur.name, lang))}</h1><p>${esc(t('home.tagline', { city: loc(cur.name, lang) }))}</p></section>
    ${cities.length > 1 ? `<div class="form"><label for="city-select">${esc(t('home.destination'))}</label>
      <select id="city-select">${cities.map((c) => `<option value="${esc(c.id)}"${c.id === city ? ' selected' : ''}>${esc(loc(c.name, lang))}</option>`).join('')}</select></div>` : ''}
    <h2>${esc(t('home.start'))}</h2>
    ${start.map((p) => `<a class="card" href="#/place/${esc(p.id)}"><h3>${esc(loc(p.name, lang))}</h3><p>${esc(loc(p.ozet, lang))}</p></a>`).join('')}
    <h2>${esc(t('home.explore'))}</h2>
    <div class="grid two">
      ${TILES.map(([href, ico, title, desc]) => `<a class="card tile${href === 'emergency' ? ' sos-tile' : ''}" href="#/${href}"><span class="ico" aria-hidden="true">${ico}</span><span><h3>${esc(t(title))}</h3><p>${esc(t(desc === 'places.title' ? 'places.count' : desc === 'home.sub.map' && !cur.pmtiles ? 'home.sub.map_plain' : desc, { n: places.length }))}</p></span></a>`).join('')}
    </div>
    <p class="note">${esc(t('home.disclaimer'))}</p>`;
  el.querySelector('#city-select')?.addEventListener('change', (e) => setCity(e.target.value));
}
