import { esc, loc } from '../util.js';
import { defaultCity, loadCityFile, loadCities, setCity } from '../data.js';
import { icon } from '../lib/icons.js';
import { photo, placeCard, routeCover, foodThumb, cityImg, section, skeleton } from '../lib/ui.js';
import { sortSponsored } from '../lib/sponsor.js';
import { fillDistances } from '../lib/where.js';
import { fillRatings } from '../lib/reviews.js';

const QUICK = [
  ['emergency', 'siren', 'quick.emergency', 'quick.emergency.sub', 'sos'],
  ['currency', 'banknote', 'quick.currency', 'quick.currency.sub'],
  ['phrases', 'languages', 'quick.phrases', 'quick.phrases.sub'],
  ['nearby', 'locate-fixed', 'quick.nearby', 'quick.nearby.sub'],
  ['season', 'cloud-sun', 'quick.weather', 'quick.weather.sub'],
  ['transport', 'bus', 'quick.transport', 'quick.transport.sub'],
];

export async function render(el, _route, { lang, t, stale }) {
  el.innerHTML = skeleton('home');
  const city = await defaultCity();
  const [places, food, routes, cities] = await Promise.all([loadCityFile(city, 'places'), loadCityFile(city, 'food'), loadCityFile(city, 'routes'), loadCities()]);
  if (stale()) return;
  const list = cities.cities;
  const cur = list.find((c) => c.id === city);
  const near = cur.nearby ? list.find((c) => c.id === cur.nearby) : null;
  const featured = sortSponsored(places).slice(0, 8);
  const foodCards = food.filter((f) => f.local).slice(0, 8).map((f) => `<a class="pcard mini" href="#/food">${photo(foodThumb(f.id), '', 'food')}<span class="pbody"><h3>${esc(loc(f.name, lang))}</h3></span></a>`).join('');
  const routeCards = routes.slice(0, 8).map((r) => `<a class="pcard mini wide" href="#/route/${esc(r.id)}">${photo(routeCover(r, true), '', 'route')}<span class="pbody"><h3>${esc(loc(r.title, lang))}</h3><p class="oz">${esc(loc(r.duration_label, lang))} · ${esc(t('routes.stops', { n: r.stops.length }))}</p></span></a>`).join('');
  el.innerHTML = `
    <section class="hero2">
      ${photo(cityImg(city), '', 'city', 'hero-ph', true)}
      <div class="hero-in">
        <p class="eyebrow">${esc(loc(cur.name, lang))}</p>
        <h1>${esc(loc(cur.intro, lang))}</h1>
        <form class="searchbox" role="search" id="hero-search">
          ${icon('search')}<input type="search" id="hero-q" placeholder="${esc(t('home.search_ph'))}" aria-label="${esc(t('nav.search'))}" enterkeyhint="search" autocomplete="off">
        </form>
      </div>
    </section>
    ${list.length > 1 ? `<div class="form city-pick"><label for="city-select">${esc(t('home.destination'))}</label>
      <select id="city-select">${list.map((c) => `<option value="${esc(c.id)}"${c.id === city ? ' selected' : ''}>${esc(loc(c.name, lang))}</option>`).join('')}</select></div>` : ''}
    <a class="nowbtn" href="#/now">${icon('sparkles')}<span><b>${esc(t('home.now'))}</b><small>${esc(t('home.now.sub'))}</small></span>${icon('chevron-right')}</a>
    <h2 class="first">${esc(t('home.quick'))}</h2>
    <div class="quick">${QUICK.map(([h, ic, title, sub, k]) => `<a class="qtile${k ? ' ' + k : ''}" href="#/${h}">${icon(ic)}<span class="qt">${esc(t(title))}</span><span class="qs">${esc(t(sub))}</span></a>`).join('')}</div>
    ${section(t('home.featured'), featured.map((p) => placeCard(p, lang, t)).join(''), '#/places', t)}
    ${foodCards ? section(t('home.food'), foodCards, '#/food', t) : ''}
    ${routeCards ? section(t('home.routes'), routeCards, '#/routes', t) : ''}
    <div id="biz-sections"></div>
    ${near ? `<a class="card tile gocity" href="#/" data-go="${esc(near.id)}">${icon('map-pin')}<span><h3>${esc(t('home.go_city', { city: loc(near.name, lang) }))}</h3><p>${esc(t('home.go_city_sub'))}</p></span></a>` : ''}
    <div class="grid two more-links">
      <a class="card tile" href="#/map">${icon('map')}<span><h3>${esc(t('nav.map'))}</h3><p>${esc(t('map.sub'))}</p></span></a>
      <a class="card tile" href="#/places">${icon('map-pin')}<span><h3>${esc(t('nav.places'))}</h3><p>${esc(t('places.count', { n: places.length }))}</p></span></a>
    </div>
    <p class="note">${esc(t('home.disclaimer'))}</p>`;
  el.querySelector('[data-go]')?.addEventListener('click', (e) => { e.preventDefault(); setCity(e.currentTarget.dataset.go); });
  el.querySelector('#city-select')?.addEventListener('change', (e) => setCity(e.target.value));
  el.querySelector('#hero-search').addEventListener('submit', (e) => {
    e.preventDefault();
    const q = el.querySelector('#hero-q').value.trim();
    location.hash = `#/search${q ? '?q=' + encodeURIComponent(q) : ''}`;
  });
  fillDistances(el, lang, t);
  fillRatings(el, lang);
  try { (await import('../lib/bizhome.js')).fill(el.querySelector('#biz-sections'), { city, lang, t, stale }); } catch { /* optional */ }
}
