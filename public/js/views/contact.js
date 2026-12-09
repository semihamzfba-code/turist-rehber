import { esc } from '../util.js';
import { CONFIG, isSet, emailOk, whatsappOk } from '../config.js';

export async function render(el, _route, { t }) {
  const mail = isSet(CONFIG.email) && emailOk(CONFIG.email);
  const wa = isSet(CONFIG.whatsapp) && whatsappOk(CONFIG.whatsapp);
  el.innerHTML = `
    <a class="back" href="#/more">← ${esc(t('more.title'))}</a>
    <h1>${esc(t('contact.title'))}</h1>
    <p class="lead">${esc(t('contact.lead'))}</p>
    ${mail || wa ? '' : `<p class="note">${esc(t('contact.unset'))}</p>`}
    <div class="actions">
      ${mail ? `<a class="btn" href="mailto:${esc(CONFIG.email)}">${esc(t('contact.email'))}: ${esc(CONFIG.email)}</a>` : ''}
      ${wa ? `<a class="btn secondary" href="https://wa.me/${esc(CONFIG.whatsapp)}" target="_blank" rel="noopener">WhatsApp</a>` : ''}
    </div>
    <p>${esc(t('contact.mistake'))}</p>
    <p><a class="btn secondary" href="#/add-business">${esc(t('section.business'))}</a></p>
    <p><a href="#/privacy">${esc(t('section.privacy'))}</a> · <a href="#/terms">${esc(t('section.terms'))}</a></p>`;
}
