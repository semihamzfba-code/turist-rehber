import { emojiIcon } from '../lib/ui.js';
import { esc, loc } from '../util.js';
import { defaultCity, loadCityFile, loadCities } from '../data.js';
import { icon } from '../lib/icons.js';

export async function render(el, _route, { lang, t, stale }) {
  const city = await defaultCity();
  const [cards, cs] = await Promise.all([loadCityFile(city, 'emergency'), loadCities()]);
  const hasHealth = !!cs.cities.find((c) => c.id === city)?.health;
  if (stale()) return;
  el.innerHTML = `
    <a class="back" href="#/">← ${esc(t('nav.home'))}</a>
    <h1>${esc(t('emergency.title'))}</h1>
    <a class="sos" href="tel:112"><span class="sos-num">112</span><span>${esc(t('emergency.call'))}</span></a>
    <p class="lead">${esc(t('emergency.call_desc'))}</p>
    ${hasHealth ? `<a class="card tile" href="#/health">${icon('siren')}<span><h3>${esc(t('health.title'))}</h3><p>${esc(t('health.open_link'))}</p></span></a>` : ''}
    <div class="actions">
      <a class="btn" href="geo:0,0?q=hospital">${esc(t('emergency.hospital_find'))}</a>
      <a class="btn secondary" href="https://www.openstreetmap.org/search?query=hospital" target="_blank" rel="noopener">${esc(t('emergency.hospital_osm'))}</a>
    </div>
    ${cards.map((c) => `<details class="acc" ${c.id === cards[0].id ? 'open' : ''}>
      <summary>${emojiIcon(c.icon)} ${esc(loc(c.title, lang))}</summary>
      <div><p class="multi">${esc(loc(c.body, lang))}</p>${(c.links || []).map((l) => `<p><a class="btn secondary" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(loc(l.label, lang))}</a></p>`).join('')}
      ${c.verify ? `<span class="badge warn">${esc(t('common.verify'))}</span>` : ''}</div></details>`).join('')}
    <p class="note">${esc(t('emergency.disclaimer'))}</p>`;
}
