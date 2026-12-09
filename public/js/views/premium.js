import { esc } from '../util.js';
import { CONFIG } from '../config.js';

export async function render(el, _route, { t }) {
  el.innerHTML = `
    <a class="back" href="#/more">← ${esc(t('more.title'))}</a>
    <h1>${esc(t('premium.title'))}</h1>
    <p class="note"><strong>${esc(t(CONFIG.premiumEnabled ? 'premium.available' : 'premium.soon'))}</strong></p>
    <p class="lead">${esc(t('premium.lead'))}</p>
    <ul class="plain">
      <li>${esc(t('premium.f1'))}</li>
      <li>${esc(t('premium.f2'))}</li>
    </ul>
    <p>${esc(t('premium.now'))}</p>
    <div class="actions"><button type="button" class="btn" disabled aria-disabled="true">${esc(t('premium.button'))}</button></div>`;
}
