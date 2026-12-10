import { esc } from '../util.js';
import { defaultCity, loadCityFile } from '../data.js';
import { buildIndex, search } from '../lib/search.js';
import { photo, placeThumb } from '../lib/ui.js';

export async function render(el, _route, { lang, t, stale }) {
  const city = await defaultCity();
  const [places, food, phrases] = await Promise.all(['places', 'food', 'phrases'].map((f) => loadCityFile(city, f)));
  if (stale()) return;
  const index = buildIndex({ places, food, phrases }, lang);
  el.innerHTML = `
    <h1>${esc(t('search.title'))}</h1>
    <div class="form">
      <label for="q">${esc(t('search.label'))}</label>
      <input id="q" type="search" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search">
    </div>
    <div id="results" aria-live="polite"></div>`;
  const input = el.querySelector('#q');
  const out = el.querySelector('#results');
  const groups = [['place', 'search.places'], ['food', 'search.food'], ['phrase', 'search.phrases']];
  function draw() {
    const q = input.value.trim();
    if (!q) { out.innerHTML = `<p class="empty">${esc(t('search.hint'))}</p>`; return; }
    const res = search(index, q);
    if (!res.length) { out.innerHTML = `<p class="empty">${esc(t('search.none'))}</p>`; return; }
    out.innerHTML = groups.map(([type, key]) => {
      const list = res.filter((r) => r.type === type);
      return list.length ? `<h2>${esc(t(key))}</h2>${list.map((r) => `<a class="card${r.type === 'place' ? ' sres' : ''}" href="${esc(r.href)}">${r.type === 'place' ? photo(placeThumb(r.id), '', r.cat, 'sres-ph') : ''}<span class="sres-b"><h3>${esc(r.title)}</h3>${r.sub ? `<p>${esc(r.sub)}</p>` : ''}</span></a>`).join('')}` : '';
    }).join('');
  }
  const q0 = new URLSearchParams((location.hash.split('?')[1]) || '').get('q');
  if (q0) input.value = q0;
  input.addEventListener('input', draw);
  draw();
  input.focus({ preventScroll: true });
}
