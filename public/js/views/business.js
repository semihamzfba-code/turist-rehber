// "Add your business": builds a ready-to-send WhatsApp message on the device. Nothing is sent automatically.
import { esc } from '../util.js';
import { BRAND, CONFIG, isSet, whatsappOk } from '../config.js';

export const TYPES = ['restaurant', 'hotel', 'tour', 'shop', 'other'];
const TYPE_EN = { restaurant: 'restaurant / café', hotel: 'hotel / guesthouse', tour: 'tour / activity', shop: 'shop / service', other: 'other' };

/** Message for the site owner (English labels, so the owner can read every request). */
export function buildMessage(f, lang) {
  const line = (k, v) => (v && v.trim() ? `${k}: ${v.trim()}` : null);
  return [
    `Business listing request – ${BRAND.name}`,
    line('Business name', f.name),
    line('Type', f.type),
    line('Area / address', f.area),
    line('Phone / e-mail', f.contact),
    line('Website', f.website),
    line('Description', f.about),
    line('App language', lang),
    line('Interested in', f.sponsored ? 'sponsored placement (paid)' : 'free listing'),
  ].filter(Boolean).join('\n');
}

export function whatsappUrl(number, text) {
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}

export async function render(el, _route, { lang, t }) {
  const ready = isSet(CONFIG.whatsapp) && whatsappOk(CONFIG.whatsapp);
  const field = (id, label, extra = '') => `<div class="field"><label for="${id}">${esc(label)}</label>${extra}</div>`;
  el.innerHTML = `
    <a class="back" href="#/more">← ${esc(t('more.title'))}</a>
    <h1>${esc(t('business.title'))}</h1>
    <p class="lead">${esc(t('business.lead'))}</p>
    <form class="form card" id="biz-form" novalidate>
      ${field('biz-name', t('business.name'), '<input id="biz-name" name="name" autocomplete="organization" required maxlength="120">')}
      ${field('biz-type', t('business.type'), `<select id="biz-type" name="type">${TYPES.map((x) => `<option value="${x}">${esc(t('business.type.' + x))}</option>`).join('')}</select>`)}
      ${field('biz-area', t('business.area'), '<input id="biz-area" name="area" autocomplete="street-address" maxlength="160">')}
      ${field('biz-contact', t('business.contact'), '<input id="biz-contact" name="contact" autocomplete="off" maxlength="120">')}
      ${field('biz-website', t('business.website'), '<input id="biz-website" name="website" type="url" inputmode="url" autocomplete="url" placeholder="https://" maxlength="200">')}
      ${field('biz-about', t('business.about'), '<textarea id="biz-about" name="about" rows="4" maxlength="600"></textarea>')}
      <label class="opt"><input type="checkbox" id="biz-sponsored" name="sponsored"><span>${esc(t('business.sponsored'))}</span></label>
    </form>
    <h2 id="biz-prev-h">${esc(t('business.preview'))}</h2>
    <textarea id="biz-preview" class="preview" readonly rows="8" aria-labelledby="biz-prev-h"></textarea>
    <p class="note" id="biz-err" role="alert" hidden>${esc(t('business.need_name'))}</p>
    ${ready ? '' : `<p class="note">${esc(t('business.unset'))}</p>`}
    <div class="actions">
      ${ready ? `<a class="btn" id="biz-send" href="#" target="_blank" rel="noopener">${esc(t('business.send'))}</a>` : ''}
      <button type="button" class="btn secondary" id="biz-copy">${esc(t('business.copy'))}</button>
    </div>
    <p class="foot" id="biz-status" role="status"></p>
    <p class="foot">${esc(t('business.privacy'))} <a href="#/privacy">${esc(t('section.privacy'))}</a></p>`;

  const $ = (s) => el.querySelector(s);
  const read = () => ({
    name: $('#biz-name').value, type: TYPE_EN[$('#biz-type').value],
    area: $('#biz-area').value, contact: $('#biz-contact').value, website: $('#biz-website').value,
    about: $('#biz-about').value, sponsored: $('#biz-sponsored').checked,
  });
  const update = () => {
    const msg = buildMessage(read(), lang);
    $('#biz-preview').value = msg;
    const send = $('#biz-send');
    if (send) send.href = whatsappUrl(CONFIG.whatsapp, msg);
  };
  const valid = () => {
    const ok = $('#biz-name').value.trim().length > 0;
    $('#biz-err').hidden = ok;
    if (!ok) $('#biz-name').focus();
    return ok;
  };
  el.querySelector('form').addEventListener('input', update);
  el.querySelector('form').addEventListener('submit', (e) => e.preventDefault());
  $('#biz-send')?.addEventListener('click', (e) => { if (!valid()) e.preventDefault(); });
  $('#biz-copy').addEventListener('click', async () => {
    if (!valid()) return;
    const text = $('#biz-preview').value;
    try { await navigator.clipboard.writeText(text); $('#biz-status').textContent = t('business.copied'); }
    catch { $('#biz-preview').select(); $('#biz-status').textContent = t('business.copy_manual'); }
  });
  update();
}
