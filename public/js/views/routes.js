import { esc, loc } from '../util.js';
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
      <h1>${esc(loc(r.title, lang))}</h1>
      <p><span class="badge">${esc(t('routes.kind.' + r.kind))}</span><span class="badge">${esc(loc(r.duration_label, lang))}</span></p>
      <p>${esc(loc(r.summary, lang))}</p>
      <h2>${esc(t('common.stops'))}</h2>
      <ol class="stops">${r.stops.map((s) => {
        const p = places.find((x) => x.id === s.place);
        return `<li><h3><a href="#/place/${esc(p.id)}">${esc(loc(p.name, lang))}</a></h3><p>${esc(loc(s.note, lang))}</p></li>`;
      }).join('')}</ol>
      <h2>${esc(t('common.tips'))}</h2>
      <p class="note">${esc(loc(r.tips, lang))}</p>`;
    return;
  }
  el.innerHTML = `
    <h1>${esc(t('routes.title'))}</h1>
    <p class="lead">${esc(t('routes.desc'))}</p>
    ${routes.map((r) => `<a class="card" href="#/route/${esc(r.id)}">
      <span class="badge">${esc(t('routes.kind.' + r.kind))}</span><span class="badge">${esc(loc(r.duration_label, lang))}</span>
      <h3>${esc(loc(r.title, lang))}</h3><p>${esc(loc(r.summary, lang))}</p></a>`).join('')}`;
}
