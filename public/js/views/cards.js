// Generic "list of titled cards" screen used for culture & etiquette and safety.
import { esc, loc } from '../util.js';
import { defaultCity, loadCityFile } from '../data.js';

export async function render(el, route, { lang, t, stale }) {
  const city = await defaultCity();
  const cards = await loadCityFile(city, route.name);
  if (stale()) return;
  el.innerHTML = `
    <a class="back" href="#/more">← ${esc(t('more.title'))}</a>
    <h1>${esc(t(route.name + '.title'))}</h1>
    ${route.name === 'safety' ? `<p class="note"><strong>${esc(t('safety.emergency'))}</strong></p>` : ''}
    ${cards.map((c) => `<details class="acc" ${c.id === cards[0].id ? 'open' : ''}>
      <summary><span aria-hidden="true">${esc(c.icon)}</span> ${esc(loc(c.title, lang))}</summary>
      <div><p class="multi">${esc(loc(c.body, lang))}</p>${(c.links || []).map((l) => `<p><a class="btn secondary" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(loc(l.label, lang))}</a></p>`).join('')}
      ${c.verify ? `<span class="badge warn">${esc(t('common.verify'))}</span>` : ''}</div></details>`).join('')}`;
}
