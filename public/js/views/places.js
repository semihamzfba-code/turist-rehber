import { esc, loc, formatDuration, osmLink, firstSentence } from '../util.js';
import { defaultCity, loadCityFile, loadAllPlaces, setCity } from '../data.js';
import { isFav, inRoute, toggleFav, toggleRoute } from '../lib/store.js';
import { isSponsored, sortSponsored, partnerUrl } from '../lib/sponsor.js';

const CATS = ['history', 'nature', 'beach', 'museum', 'neighborhood', 'town', 'activity'];

export async function render(el, route, ctx) {
  const city = await defaultCity();
  if (route.name === 'place') {
    // Look in the current city first (one small file); only if the place is not there, search the others.
    // A saved place may belong to another city: switch to that city (quietly) so map links work.
    const id = route.params[0];
    const here = await loadCityFile(city, 'places');
    if (ctx.stale()) return;
    if (here.some((x) => x.id === id)) return detail(el, here, id, ctx);
    const all = await loadAllPlaces();
    if (ctx.stale()) return;
    const hit = all.find((x) => x.id === id);
    if (hit && hit.city !== city) setCity(hit.city, { silent: true });
    return detail(el, all, id, ctx);
  }
  const places = await loadCityFile(city, 'places');
  if (ctx.stale()) return;
  return list(el, places, ctx);
}

function list(el, places, { lang, t }) {
  let cat = 'all';
  const draw = () => {
    const shown = sortSponsored(places.filter((p) => cat === 'all' || p.category === cat));
    el.innerHTML = `
      <h1>${esc(t('places.title'))}</h1>
      <div class="chips" role="group" aria-label="${esc(t('common.categories'))}">
        ${['all', ...CATS].map((c) => `<button type="button" class="chip" data-cat="${c}" aria-pressed="${c === cat}">${esc(c === 'all' ? t('common.all') : t('category.' + c))}</button>`).join('')}
      </div>
      <div>${shown.map((p) => `
        <a class="card" href="#/place/${esc(p.id)}">
          ${isSponsored(p) ? `<span class="badge sponsor">${esc(t('sponsor.label'))}</span>` : ''}<span class="badge">${esc(t('category.' + p.category))}</span>
          <span class="badge ${p.entry.fee === 'free' ? '' : 'warn'}">${esc(t('fee.' + p.entry.fee))}</span>
          <h2 class="ct">${esc(loc(p.name, lang))}</h2>
          <p>${esc(firstSentence(loc(p.summary, lang)))}.</p>
        </a>`).join('')}</div>`;
    el.querySelectorAll('.chip').forEach((b) => b.addEventListener('click', () => { cat = b.dataset.cat; draw(); el.querySelector(`.chip[data-cat="${cat}"]`).focus(); }));
  };
  draw();
}

function detail(el, places, id, { lang, t }) {
  const p = places.find((x) => x.id === id);
  if (!p) throw Object.assign(new Error('place not found'), { notFound: true });
  const approx = p.entry.verified ? '' : `<span class="badge warn">${esc(t('common.verify'))}</span>`;
  el.innerHTML = `
    <a class="back" href="#/places">← ${esc(t('places.title'))}</a>
    <h1>${esc(loc(p.name, lang))}</h1>
    <p>${isSponsored(p) ? `<span class="badge sponsor">${esc(t('sponsor.label'))}</span>` : ''}<span class="badge">${esc(t('category.' + p.category))}</span><span class="badge ${p.entry.fee === 'free' ? '' : 'warn'}">${esc(t('fee.' + p.entry.fee))}</span></p>
    <p>${esc(loc(p.summary, lang))}</p>
    <dl class="facts">
      <dt>${esc(t('common.duration'))}</dt><dd>${esc(formatDuration(p.duration, t('common.hours_short'), lang))}</dd>
      <dt>${esc(t('common.best_time'))}</dt><dd>${esc(loc(p.best_time, lang))}</dd>
      <dt>${esc(t('common.getting_there'))} ${approx}</dt><dd>${esc(loc(p.getting_there, lang))}</dd>
      <dt>${esc(t('common.entry'))} ${approx}</dt><dd>${esc(loc(p.entry.note, lang))}<br><small class="foot">${esc(t('common.written', { date: p.entry.written }))}</small></dd>
      <dt>${esc(t('common.accessibility'))} ${approx}</dt><dd>${esc(loc(p.accessibility, lang))}</dd>
    </dl>
    <p class="note">${esc(t('common.approx'))}${p.coords && p.coords_approx ? ' ' + esc(t('common.coords_approx')) + '.' : ''}</p>
    <div class="actions">
      <button type="button" class="btn secondary" id="fav-btn" aria-pressed="${isFav(p.id)}">${esc(t(isFav(p.id) ? 'place.saved' : 'place.save'))}${isFav(p.id) ? ' ★' : ' ☆'}</button>
      <button type="button" class="btn secondary" id="route-btn" aria-pressed="${inRoute(p.id)}">${esc(t(inRoute(p.id) ? 'place.in_route' : 'place.add_route'))}${inRoute(p.id) ? ' ✓' : ''}</button>
    </div>
    ${partnerUrl(p) ? `<p><a class="btn secondary" href="${esc(partnerUrl(p))}" target="_blank" rel="sponsored nofollow noopener">${esc(t('partner.cta'))}</a><br><small class="foot">${esc(t('partner.note'))}</small></p>` : ''}
    ${p.coords ? `<div class="actions">
      <a class="btn" href="#/map?place=${esc(p.id)}">${esc(t('common.show_on_map'))}</a>
      <a class="btn secondary" href="${osmLink(p.coords)}" target="_blank" rel="noopener">${esc(t('common.open_osm'))}</a>
    </div>` : ''}`;

  const fav = el.querySelector('#fav-btn');
  const rt = el.querySelector('#route-btn');
  const refresh = () => {
    fav.setAttribute('aria-pressed', String(isFav(p.id)));
    fav.textContent = t(isFav(p.id) ? 'place.saved' : 'place.save') + (isFav(p.id) ? ' ★' : ' ☆');
    rt.setAttribute('aria-pressed', String(inRoute(p.id)));
    rt.textContent = t(inRoute(p.id) ? 'place.in_route' : 'place.add_route') + (inRoute(p.id) ? ' ✓' : '');
  };
  fav.addEventListener('click', () => { toggleFav(p.id); refresh(); });
  rt.addEventListener('click', () => { toggleRoute(p.id); refresh(); });
}
