import { esc, loc, formatDuration, osmLink } from '../util.js';
import { icon } from '../lib/icons.js';
import { gallery, placeCard, skeleton } from '../lib/ui.js';
import { fillDistances } from '../lib/where.js';
import { fillRatings, loadSummary, mount as mountReviews } from '../lib/reviews.js';
import { defaultCity, loadCityFile, loadAllPlaces, setCity } from '../data.js';
import { isFav, inRoute, toggleFav, toggleRoute } from '../lib/store.js';
import { loadBusinesses } from '../lib/biz.js';
import { isSponsored, sortSponsored, partnerUrl } from '../lib/sponsor.js';

const CATS = ['history', 'nature', 'beach', 'museum', 'neighborhood', 'town', 'activity'];

export async function render(el, route, ctx) {
  el.innerHTML = skeleton();
  const city = await defaultCity();
  if (route.name === 'place') {
    // Look in the current city first (one small file); only if the place is not there, search the others.
    // A saved place may belong to another city: switch to that city (quietly) so map links work.
    const id = route.params[0];
    const here = await loadCityFile(city, 'places');
    if (ctx.stale()) return;
    if (here.some((x) => x.id === id)) return detail(el, here, id, ctx, city);
    const all = await loadAllPlaces();
    if (ctx.stale()) return;
    const hit = all.find((x) => x.id === id);
    if (hit && hit.city !== city) setCity(hit.city, { silent: true });
    return detail(el, all, id, ctx, hit?.city || city);
  }
  const places = await loadCityFile(city, 'places');
  if (ctx.stale()) return;
  return list(el, places, ctx);
}

const SORTS = ['manzara', 'deger', 'temizlik', 'sakin'];

async function list(el, places, { lang, t }) {
  let cat = 'all';
  let sort = '';
  const sum = await loadSummary();
  const draw = () => {
    let shown = sortSponsored(places.filter((p) => cat === 'all' || p.category === cat));
    // Rating sort: only places with at least 5 ratings for that heading, best first
    if (sort && sum) shown = shown.filter((p) => sum[p.id]?.[sort] != null).sort((a, b) => sum[b.id][sort] - sum[a.id][sort] || sum[b.id].n - sum[a.id].n);
    el.innerHTML = `
      <h1>${esc(t('places.title'))}</h1>
      <div class="chips" role="group" aria-label="${esc(t('common.categories'))}">
        ${['all', ...CATS].map((c) => `<button type="button" class="chip" data-cat="${c}" aria-pressed="${c === cat}">${esc(c === 'all' ? t('common.all') : t('category.' + c))}</button>`).join('')}
      </div>
      ${sum ? `<div class="chips" role="group" aria-label="${esc(t('places.sort'))}">${SORTS.map((c) => `<button type="button" class="chip" data-sort="${c}" aria-pressed="${c === sort}">${esc(t('places.best.' + c))}</button>`).join('')}</div>` : ''}
      ${sort && !shown.length ? `<p class="note">${esc(t('places.sort_none'))}</p>` : ''}
      <div class="plist">${shown.map((p) => placeCard(p, lang, t, { level: 2 })).join('')}</div>`;
    fillDistances(el, lang, t);
    fillRatings(el, lang);
    el.querySelectorAll('[data-cat]').forEach((b) => b.addEventListener('click', () => { cat = b.dataset.cat; draw(); el.querySelector(`.chip[data-cat="${cat}"]`).focus(); }));
    el.querySelectorAll('[data-sort]').forEach((b) => b.addEventListener('click', () => { const v = b.dataset.sort; sort = sort === v ? '' : v; draw(); el.querySelector(`.chip[data-sort="${v}"]`).focus(); }));
  };
  draw();
}

function detail(el, places, id, { lang, t }, city) {
  const p = places.find((x) => x.id === id);
  if (!p) throw Object.assign(new Error('place not found'), { notFound: true });
  const approx = p.entry.verified ? '' : `<span class="badge warn">${esc(t('common.verify'))}</span>`;
  const name = loc(p.name, lang);
  const tile = (ic, label, body, extra = '') => `<div class="info"><span class="info-ic">${icon(ic)}</span><div><h2 class="ct">${esc(label)} ${extra}</h2><p>${body}</p></div></div>`;
  const dir = p.coords ? `https://www.google.com/maps/dir/?api=1&destination=${p.coords[0]},${p.coords[1]}` : '';
  el.innerHTML = `
    <a class="back" href="#/places">${icon('arrow-left')} ${esc(t('places.title'))}</a>
    <div class="gallery" role="group" aria-label="${esc(name)}">${gallery('yer', p.id, { alt: name, cat: p.category })}</div>
    <h1>${esc(name)}</h1>
    <p>${isSponsored(p) ? `<span class="badge sponsor">${esc(t('sponsor.label'))}</span>` : ''}<span class="badge">${esc(t('category.' + p.category))}</span><span class="badge ${p.entry.fee === 'free' ? '' : 'warn'}">${esc(t('fee.' + p.entry.fee))}</span></p>
    <p>${esc(loc(p.summary, lang))}</p>
    <div class="actions three">
      ${dir ? `<a class="btn" href="${dir}" target="_blank" rel="noopener">${icon('navigation')}${esc(t('place.directions'))}</a>` : ''}
      <button type="button" class="btn secondary" id="fav-btn" aria-pressed="${isFav(p.id)}"></button>
      <button type="button" class="btn secondary" id="share-btn">${icon('share-2')}${esc(t('place.share'))}</button>
    </div>
    ${p.sections ? `<h2>${esc(t('place.sections'))}</h2><div class="acc-list">${p.sections.map((s) => `<details class="acc"><summary>${esc(loc(s.title, lang))}</summary><div><p>${esc(loc(s.body, lang))}</p></div></details>`).join('')}</div>` : ''}
    <div class="infos">
      ${p.tips ? tile('shield-alert', t('place.tips'), esc(loc(p.tips, lang))) : ''}
      ${tile('clock', t('common.duration'), esc(formatDuration(p.duration, t('common.hours_short'), lang)))}
      ${tile('sun', t('common.best_time'), esc(loc(p.best_time, lang)))}
      ${tile('bus', t('common.getting_there'), esc(loc(p.getting_there, lang)), approx)}
      ${tile('ticket', t('common.entry'), `${esc(loc(p.entry.note, lang))}<br><small class="foot">${esc(t('common.written', { date: p.entry.written }))}</small>`, approx)}
      ${tile('accessibility', t('common.accessibility'), esc(loc(p.accessibility, lang)), approx)}
    </div>
    <div id="tours"></div>
    <div id="rev"></div>
    <p class="note">${esc(t('common.approx'))}${p.coords && p.coords_approx ? ' ' + esc(t('common.coords_approx')) + '.' : ''}</p>
    ${partnerUrl(p) ? `<p><a class="btn secondary" href="${esc(partnerUrl(p))}" target="_blank" rel="sponsored nofollow noopener">${esc(t('partner.cta'))}</a><br><small class="foot">${esc(t('partner.note'))}</small></p>` : ''}
    <div class="actions">
      <button type="button" class="btn secondary" id="route-btn" aria-pressed="${inRoute(p.id)}"></button>
      ${p.coords ? `<a class="btn secondary" href="#/map?place=${esc(p.id)}">${icon('map')}${esc(t('common.show_on_map'))}</a>
      <a class="btn secondary" href="${osmLink(p.coords)}" target="_blank" rel="noopener">${icon('external-link')}${esc(t('common.open_osm'))}</a>` : ''}
    </div>`;

  mountReviews(el.querySelector("#rev"), p, { lang, t });
  if (p.category === 'activity') tours(el.querySelector('#tours'), city, { lang, t });
  const fav = el.querySelector('#fav-btn');
  const rt = el.querySelector('#route-btn');
  const refresh = () => {
    fav.setAttribute('aria-pressed', String(isFav(p.id)));
    fav.innerHTML = icon('heart', isFav(p.id) ? 'filled' : '') + esc(t(isFav(p.id) ? 'place.saved' : 'place.save'));
    rt.setAttribute('aria-pressed', String(inRoute(p.id)));
    rt.innerHTML = icon(inRoute(p.id) ? 'check' : 'plus') + esc(t(inRoute(p.id) ? 'place.in_route' : 'place.add_route'));
  };
  refresh();
  fav.addEventListener('click', () => { toggleFav(p.id); refresh(); import('../lib/sync.js').then((m) => m.push()).catch(() => {}); });
  rt.addEventListener('click', () => { toggleRoute(p.id); refresh(); import('../lib/sync.js').then((m) => m.push()).catch(() => {}); });
  el.querySelector('#share-btn').addEventListener('click', async () => {
    const url = location.href;
    try { if (navigator.share) { await navigator.share({ title: name, text: loc(p.ozet, lang), url }); return; } } catch { return; }
    try { await navigator.clipboard.writeText(url); document.getElementById('announcer').textContent = t('place.link_copied'); toast(t('place.link_copied')); } catch { /* ignore */ }
  });
}

function toast(msg) {
  const d = document.createElement('div');
  d.className = 'toast'; d.setAttribute('role', 'status'); d.textContent = msg;
  document.body.appendChild(d);
  setTimeout(() => d.remove(), 2200);
}

/** "Recommended tours": the partner tour businesses of this city, shown on activity pages. Nothing is shown when there are none. */
async function tours(box, city, { lang, t }) {
  if (!box) return;
  try {
    const [{ list }, { bizCard }] = await Promise.all([loadBusinesses(), import('./biz.js')]);
    const mine = list.filter((b) => b.tur === 'tur' && b.sehir === city).sort((a, b) => (b.one_cikan - a.one_cikan) || (a.sira - b.sira));
    if (!mine.length || !box.isConnected) return;
    box.innerHTML = `<section class="tours"><h2>${esc(t('tours.recommended'))}</h2><div class="plist">${mine.map((b) => bizCard(b, lang, t, 3)).join('')}</div><p class="note">${esc(t('tours.note'))}</p></section>`;
  } catch { /* optional */ }
}
