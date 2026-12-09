import { esc, loc } from '../util.js';
import { icon } from '../lib/icons.js';
import { photo, placeThumb } from '../lib/ui.js';
import { defaultCity, loadCityFile, loadCities } from '../data.js';
import { getWeather, codeGroup } from '../lib/weather.js';
import { userPos } from '../lib/where.js';
import { loadSummary } from '../lib/reviews.js';
import { suggest } from '../lib/now.js';
import { formatKm } from '../lib/geo.js';
import { hotelPos } from '../lib/hotel.js';

const RAIN_GROUPS = [3, 4, 6, 7];

export async function render(el, _route, { lang, t, stale }) {
  const city = await defaultCity();
  const [places, cities] = await Promise.all([loadCityFile(city, 'places'), loadCities()]);
  if (stale()) return;
  el.innerHTML = `<a class="back" href="#/">${icon('arrow-left')} ${esc(t('nav.home'))}</a><h1>${icon('sparkles')} ${esc(t('now.title'))}</h1>
    <p class="lead" id="now-ctx">${esc(t('now.loading'))}</p><div id="now-list" aria-live="polite"></div>
    <p><button type="button" class="btn secondary" id="now-loc">${icon('locate-fixed')}${esc(t('now.use_loc'))}</button></p>
    <p class="note">${esc(t('now.note'))}</p>`;
  const center = cities.cities.find((c) => c.id === city)?.center;
  const [w, ratings] = await Promise.all([center ? getWeather(city, center) : null, loadSummary()]);
  let origin = await userPos(); let originKind = origin ? 'you' : '';
  if (!origin) { origin = hotelPos(); originKind = origin ? 'hotel' : ''; }
  if (stale()) return;
  const draw = () => {
    const d = new Date();
    const rain = !!w && RAIN_GROUPS.includes(codeGroup(w.code));
    const items = suggest(places, { hour: d.getHours(), month: d.getMonth() + 1, temp: w ? w.temp : null, rain, origin, ratings }, 3);
    el.querySelector('#now-ctx').textContent = `${d.toLocaleTimeString(lang, { hour: '2-digit', minute: '2-digit' })}${w ? ` · ${w.temp}° · ${t('weather.code.' + codeGroup(w.code))}` : ''}${originKind ? ' · ' + (originKind === 'hotel' ? t('now.from_hotel') : t('now.from_you')) : ''}`;
    el.querySelector('#now-list').innerHTML = items.map(({ place: p, why, km }) => `<article class="card now-card">
      <a class="pcard" href="#/place/${esc(p.id)}">${photo(placeThumb(p.id), '', p.category)}<span class="pbody"><h2>${esc(loc(p.name, lang))}</h2>
        <p class="why">${esc(t('now.why.' + why))}</p>${km !== null ? `<span class="dist">${esc(t('common.km_away', { km: formatKm(km, lang) }))}</span>` : ''}</span></a>
      ${p.coords ? `<a class="btn" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${p.coords[0]},${p.coords[1]}">${icon('navigation')}${esc(t('place.directions'))}</a>` : ''}</article>`).join('');
  };
  draw();
  el.querySelector('#now-loc').addEventListener('click', () => {
    navigator.geolocation?.getCurrentPosition((r) => { origin = [r.coords.latitude, r.coords.longitude]; originKind = 'you'; draw(); }, () => { el.querySelector('#now-ctx').textContent += ' · ' + t('now.loc_denied'); }, { timeout: 8000 });
  });
}
