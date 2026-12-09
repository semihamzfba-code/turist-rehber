import { esc } from '../util.js';
import { icon } from '../lib/icons.js';
import { SECTIONS } from '../lib/ui.js';

export async function render(el, _route, { t }) {
  el.innerHTML = `
    <h1>${esc(t('more.title'))}</h1>
    <div class="quick-settings" id="qs"></div>
    ${SECTIONS.map(([h, ic, a, b]) => `<a class="card tile" href="#/${h}">${icon(ic)}<span><h2 class="ct">${esc(t(a))}</h2><p>${esc(t(b))}</p></span></a>`).join('')}
    <h2>${esc(t('more.about'))}</h2>
    <p>${esc(t('more.about.body'))}</p>
    <p class="foot">${esc(t('more.maps'))}</p>
    <p class="foot"><a href="https://github.com/semihamzfba-code/turist-rehber/blob/main/KAYNAKLAR.md" target="_blank" rel="noopener">${esc(t('more.credits'))}</a></p>`;
  (await import('../lib/quicksettings.js')).mount(el.querySelector('#qs'), t);
}
