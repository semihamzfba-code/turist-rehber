import { emojiIcon } from '../lib/ui.js';
import { esc, loc } from '../util.js';
import { defaultCity, loadCityFile } from '../data.js';

export async function render(el, _route, { lang, t, stale }) {
  const city = await defaultCity();
  const cards = await loadCityFile(city, 'practical');
  if (stale()) return;
  el.innerHTML = `
    <a class="back" href="#/more">← ${esc(t('more.title'))}</a>
    <h1>${esc(t('section.practical'))}</h1>
    ${cards.map((c) => `<details class="acc" ${c.id === 'emergency' ? 'open' : ''}>
      <summary>${emojiIcon(c.icon)} ${esc(loc(c.title, lang))}</summary>
      <div><p>${esc(loc(c.body, lang))}</p>${c.verify ? `<span class="badge warn">${esc(t('common.verify'))}</span>` : ''}</div></details>`).join('')}
    <p class="note">${esc(t('home.disclaimer'))}</p>`;
}
