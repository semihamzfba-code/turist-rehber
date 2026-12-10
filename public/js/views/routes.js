import { esc, loc } from '../util.js';
import { photo, gallery, placeImg, routeCover } from '../lib/ui.js';
import { photosFor } from '../lib/content.js';
import { defaultCity, loadCityFile } from '../data.js';

export async function render(el, route, ctx) {
  const city = await defaultCity();
  const [routes, places] = await Promise.all([loadCityFile(city, 'routes'), loadCityFile(city, 'places')]);
  if (ctx.stale()) return;
  const { lang, t } = ctx;
  if (route.name === 'route') {
    const r = routes.find((x) => x.id === route.params[0]);
    if (!r) throw Object.assign(new Error('route not found'), { notFound: true });
    el.innerHTML = `
      <a class="back" href="#/routes">← ${esc(t('routes.title'))}</a>
      <div class="gallery" role="group" aria-label="${esc(loc(r.title, lang))}">${gallery('rota', r.pid || r.id, { alt: loc(r.title, lang), cat: 'route', cls: 'g-item', def: photosFor('rota', r.pid || r.id, null).length ? null : routeDef(r) })}</div>
      <h1>${esc(loc(r.title, lang))}</h1>
      <p><span class="badge">${esc(t('routes.kind.' + r.kind))}</span><span class="badge">${esc(loc(r.duration_label, lang))}</span></p>
      <p>${esc(loc(r.summary, lang))}</p>
      <h2>${esc(t('common.stops'))}</h2>
      ${renderStops(r, places, lang, t)}
      <h2>${esc(t('common.tips'))}</h2>
      <p class="note">${esc(loc(r.tips, lang))}</p>`;
    return;
  }
  el.innerHTML = `
    <h1>${esc(t('routes.title'))}</h1>
    <p class="lead">${esc(t('routes.desc'))}</p>
    ${routes.map((r) => `<a class="card fcard" href="#/route/${esc(r.id)}">
      ${photo(routeCover(r, true), '', 'route', 'fph')}
      <span class="badge">${esc(t('routes.kind.' + r.kind))}</span><span class="badge">${esc(loc(r.duration_label, lang))}</span>
      <h2 class="ct">${esc(loc(r.title, lang))}</h2><p>${esc(loc(r.summary, lang))}</p></a>`).join('')}`;
}

/** Default photo of a route: the cover of its first stop (credit comes from the bundled sources only for bundled photos). */
function routeDef(r) {
  const src = placeImg(r.stops[0]?.place);
  if (!src.startsWith('img/places/') || src.endsWith('/_none.webp')) return null; // no photo for the first stop: the placeholder card shows
  return { src, thumb: src, key: src.startsWith('img/') ? `places/${r.stops[0]?.place}` : '' };
}

function stopItem(s, places, lang) {
  const p = places.find((x) => x.id === s.place);
  return `<li><h3><a href="#/place/${esc(p.id)}">${esc(loc(p.name, lang))}</a></h3><p>${esc(loc(s.note, lang))}</p></li>`;
}

function renderStops(r, places, lang, t) {
  const days = [...new Set(r.stops.map((s) => s.day ?? 0))];
  if (days.length === 1 && days[0] === 0) return `<ol class="stops">${r.stops.map((s) => stopItem(s, places, lang)).join('')}</ol>`;
  return days.map((d) => `<h3 class="day">${esc(t('routes.day', { n: d || 1 }))}</h3>
    <ol class="stops">${r.stops.filter((s) => (s.day ?? 0) === d).map((s) => stopItem(s, places, lang)).join('')}</ol>`).join('');
}
