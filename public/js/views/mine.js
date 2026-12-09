import { esc, loc } from '../util.js';
import { defaultCity, loadCityFile } from '../data.js';
import { favourites, myRoute, toggleFav, toggleRoute, moveInRoute, prune } from '../lib/store.js';

export async function render(el, _route, { lang, t, stale }) {
  const city = await defaultCity();
  const places = await loadCityFile(city, 'places');
  if (stale()) return;
  prune(places.map((p) => p.id));
  const byId = new Map(places.map((p) => [p.id, p]));
  const name = (id) => loc(byId.get(id).name, lang);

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
        <div class="actions"><a class="btn" href="#/map?mine=1">${esc(t('mine.show_map'))}</a></div>` : `<p class="empty">${esc(t('mine.route_empty'))}</p>`}
      <h2>${esc(t('mine.favs'))}</h2>
      ${favs.length ? favs.map((id) => `<div class="card"><h3><a href="#/place/${esc(id)}">${esc(name(id))}</a></h3>
        <div class="row-actions"><button type="button" class="chip" data-act="unfav" data-id="${esc(id)}">${esc(t('mine.unsave'))}</button>
        <button type="button" class="chip" data-act="addroute" data-id="${esc(id)}" ${route.includes(id) ? 'disabled' : ''}>${esc(t('mine.add_route'))}</button></div></div>`).join('') : `<p class="empty">${esc(t('mine.favs_empty'))}</p>`}
      <p class="foot">${esc(t('mine.privacy'))}</p>`;
    el.querySelectorAll('button[data-act]').forEach((b) => b.addEventListener('click', () => {
      const { act, id } = b.dataset;
      if (act === 'up') moveInRoute(id, -1);
      else if (act === 'down') moveInRoute(id, 1);
      else if (act === 'rm') toggleRoute(id);
      else if (act === 'unfav') toggleFav(id);
      else if (act === 'addroute') toggleRoute(id);
      draw();
      const again = el.querySelector(`button[data-act="${act}"][data-id="${id}"]:not([disabled])`) || el.querySelector('h1');
      if (again) { if (again.tagName === 'H1') again.setAttribute('tabindex', '-1'); again.focus(); }
    }));
  }
  draw();
}
