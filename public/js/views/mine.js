import { esc, loc } from '../util.js';
import { loadAllPlaces } from '../data.js';
import { favourites, myRoute, toggleFav, toggleRoute, moveInRoute, prune } from '../lib/store.js';

export async function render(el, _route, { lang, t, stale }) {
  const places = await loadAllPlaces();
  if (stale()) return;
  prune(places.map((p) => p.id));
  const byId = new Map(places.map((p) => [p.id, p]));
  const name = (id) => loc(byId.get(id).name, lang);

  const shared = new URLSearchParams((location.hash.split('?')[1]) || '').get('r');
  if (shared) {
    const ids = shared.split(',').filter((id) => byId.has(id));
    el.innerHTML = `<h1>${esc(t('mine.shared_title'))}</h1>
      <ol class="stops">${ids.map((id) => `<li><h3><a href="#/place/${esc(id)}">${esc(name(id))}</a></h3></li>`).join('')}</ol>
      <div class="actions"><button type="button" class="btn" id="imp">${esc(t('mine.import'))}</button><a class="btn secondary" href="#/mine">${esc(t('mine.title'))}</a></div>`;
    el.querySelector('#imp').addEventListener('click', () => { const cur = myRoute(); ids.filter((id) => !cur.includes(id)).forEach((id) => toggleRoute(id)); import('../lib/sync.js').then((m) => m.push()).catch(() => {}); location.hash = '#/mine'; });
    return;
  }

  function draw(focusSel) {
    const favs = favourites();
    const route = myRoute();
    el.innerHTML = `
      <h1>${esc(t('mine.title'))}</h1>
      <p class="lead">${esc(t('mine.desc'))}</p>
      <h2>${esc(t('mine.route'))}</h2>
      ${route.length ? `<ol class="stops">${route.map((id, i) => `<li><h3><a href="#/place/${esc(id)}">${esc(name(id))}</a></h3>
        <div class="row-actions">
          <button type="button" class="chip" data-act="up" data-id="${esc(id)}" ${i === 0 ? 'disabled' : ''} aria-label="${esc(t('mine.up'))}: ${esc(name(id))}">↑</button>
          <button type="button" class="chip" data-act="down" data-id="${esc(id)}" ${i === route.length - 1 ? 'disabled' : ''} aria-label="${esc(t('mine.down'))}: ${esc(name(id))}">↓</button>
          <button type="button" class="chip" data-act="rm" data-id="${esc(id)}" aria-label="${esc(t('mine.remove'))}: ${esc(name(id))}">✕</button>
        </div></li>`).join('')}</ol>
        <div class="actions"><a class="btn" href="#/map?mine=1">${esc(t('mine.show_map'))}</a><button type="button" class="btn secondary" id="share-route">${esc(t('mine.share'))}</button></div>` : `<p class="empty">${esc(t('mine.route_empty'))}</p>`}
      <h2>${esc(t('mine.favs'))}</h2>
      ${favs.length ? favs.map((id) => `<div class="card"><h3><a href="#/place/${esc(id)}">${esc(name(id))}</a></h3>
        <div class="row-actions"><button type="button" class="chip" data-act="unfav" data-id="${esc(id)}">${esc(t('mine.unsave'))}</button>
        <button type="button" class="chip" data-act="addroute" data-id="${esc(id)}" ${route.includes(id) ? 'disabled' : ''}>${esc(t('mine.add_route'))}</button></div></div>`).join('') : `<p class="empty">${esc(t('mine.favs_empty'))}</p>`}
      <p class="foot">${esc(t('mine.privacy'))}</p>`;
    el.querySelector('#share-route')?.addEventListener('click', async () => {
      const url = `${location.origin}${location.pathname}#/mine?r=${myRoute().join(',')}`;
      try { if (navigator.share) { await navigator.share({ title: t('mine.title'), url }); return; } } catch { return; }
      try { await navigator.clipboard.writeText(url); document.getElementById('announcer').textContent = t('place.link_copied'); } catch { /* ignore */ }
    });
    el.querySelectorAll('button[data-act]').forEach((b) => b.addEventListener('click', () => {
      const { act, id } = b.dataset;
      if (act === 'up') moveInRoute(id, -1);
      else if (act === 'down') moveInRoute(id, 1);
      else if (act === 'rm') toggleRoute(id);
      else if (act === 'unfav') toggleFav(id);
      else if (act === 'addroute') toggleRoute(id);
      import('../lib/sync.js').then((m) => m.push()).catch(() => {});
      draw();
      const again = el.querySelector(`button[data-act="${act}"][data-id="${id}"]:not([disabled])`) || el.querySelector('h1');
      if (again) { if (again.tagName === 'H1') again.setAttribute('tabindex', '-1'); again.focus(); }
    }));
  }
  draw();
}
