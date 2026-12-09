import { esc } from '../util.js';
import { icon } from '../lib/icons.js';
import { GOOGLE_LOGIN_ENABLED } from '../config.js';
import { isSignedIn, userEmail, userId, sendMagicLink, signOut, googleLoginUrl, rest, rpc } from '../lib/supa.js';
import { setLang, getLang } from '../i18n.js';
import { pull } from '../lib/sync.js';

const PENDING = 'consent.pending';

export async function render(el, _route, { lang, t, stale }) {
  if (!isSignedIn()) return loggedOut(el, lang, t);
  el.innerHTML = `<h1>${esc(t('acct.title'))}</h1><p class="loading">${esc(t('common.loading'))}…</p>`;
  const [rows, admin] = await Promise.all([rest(`profiller?select=*&id=eq.${userId()}`), rpc('ben_admin')]);
  if (stale()) return;
  const prof = rows && rows[0];
  if (rows && !prof) {
    // first sign-in: create the profile with the consent given before the link was sent
    const consent = localStorage.getItem(PENDING) || new Date().toISOString();
    await rest('profiller', { method: 'POST', body: { id: userId(), dil: lang, onay_tarihi: consent }, prefer: 'return=minimal' });
    try { localStorage.removeItem(PENDING); } catch { /* ignore */ }
  }
  const synced = await pull();
  if (stale()) return;
  const p = prof || { dil: lang };
  el.innerHTML = `
    <h1>${esc(t('acct.title'))}</h1>
    <p class="lead">${esc(t('acct.signed', { email: userEmail() }))}</p>
    ${rows === null ? `<p class="note">${esc(t('acct.offline'))}</p>` : ''}
    ${synced ? `<p class="foot">${icon('check')} ${esc(t('acct.synced'))}</p>` : ''}
    ${admin === true ? `<p><a class="btn" href="#/admin">${icon('layout-dashboard')}${esc(t('acct.admin'))}</a></p>` : ''}
    <form class="form" id="pf"><h2 class="ct">${esc(t('acct.profile'))}</h2>
      <label for="pf-name">${esc(t('acct.name'))}</label><input id="pf-name" autocomplete="name" value="${esc(p.ad || '')}">
      <label for="pf-country">${esc(t('acct.country'))}</label><input id="pf-country" autocomplete="country-name" value="${esc(p.ulke || '')}">
      <label for="pf-lang">${esc(t('acct.lang'))}</label>
      <select id="pf-lang"><option value="en">English</option><option value="de">Deutsch</option><option value="ru">Русский</option><option value="tr">Türkçe</option></select>
      <button class="btn" type="submit">${esc(t('acct.save'))}</button><p class="foot" id="pf-msg" role="status"></p></form>
    <div class="actions"><button type="button" class="btn secondary" id="out">${icon('log-out')}${esc(t('acct.logout'))}</button>
      <button type="button" class="btn danger" id="del">${icon('trash-2')}${esc(t('acct.delete'))}</button></div>
    <p><a href="#/privacy">${esc(t('acct.privacy_link'))}</a></p>`;
  el.querySelector('#pf-lang').value = p.dil || lang;
  el.querySelector('#pf').addEventListener('submit', async (e) => {
    e.preventDefault();
    const dil = el.querySelector('#pf-lang').value;
    const r = await rest('profiller?on_conflict=id', { method: 'POST', prefer: 'resolution=merge-duplicates,return=minimal', body: { id: userId(), ad: el.querySelector('#pf-name').value.trim() || null, ulke: el.querySelector('#pf-country').value.trim() || null, dil } });
    el.querySelector('#pf-msg').textContent = r === null ? t('acct.offline') : t('acct.saved');
    if (r !== null && dil !== getLang()) { await setLang(dil); location.reload(); }
  });
  el.querySelector('#out').addEventListener('click', async () => { await signOut(); location.hash = '#/account'; });
  el.querySelector('#del').addEventListener('click', async () => {
    if (!confirm(t('acct.delete_confirm'))) return;
    const r = await rpc('hesabimi_sil');
    if (r === null) { el.querySelector('#pf-msg').textContent = t('acct.delete_error'); return; }
    await signOut();
    ['favs.v1', 'myroute.v1', PENDING].forEach((k) => { try { localStorage.removeItem(k); } catch { /* ignore */ } });
    alert(t('acct.deleted'));
    location.hash = '#/';
  });
}

function loggedOut(el, lang, t) {
  el.innerHTML = `
    <h1>${esc(t('acct.title'))}</h1>
    <p class="lead">${esc(t('acct.intro'))}</p>
    <h2>${esc(t('acct.benefits'))}</h2>
    <ul class="plain"><li>${esc(t('acct.b1'))}</li><li>${esc(t('acct.b2'))}</li></ul>
    <form class="form" id="lf">
      <label for="lf-email">${esc(t('acct.email'))}</label><input id="lf-email" type="email" autocomplete="email" inputmode="email" required>
      <label class="opt"><input type="checkbox" id="lf-consent"><span>${esc(t('acct.consent'))} <a href="#/privacy">${esc(t('acct.privacy_link'))}</a></span></label>
      <button class="btn" type="submit">${icon('mail')}${esc(t('acct.send'))}</button>
      ${GOOGLE_LOGIN_ENABLED ? `<a class="btn secondary" id="lf-google" href="${esc(googleLoginUrl())}">${esc(t('acct.google'))}</a>` : ''}
      <p class="foot" id="lf-msg" role="status"></p>
    </form>`;
  const msg = el.querySelector('#lf-msg');
  const consent = el.querySelector('#lf-consent');
  el.querySelector('#lf-google')?.addEventListener('click', (e) => { if (!consent.checked) { e.preventDefault(); msg.textContent = t('acct.consent_needed'); } else { try { localStorage.setItem(PENDING, new Date().toISOString()); } catch { /* ignore */ } } });
  el.querySelector('#lf').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!consent.checked) { msg.textContent = t('acct.consent_needed'); consent.focus(); return; }
    const email = el.querySelector('#lf-email').value.trim();
    msg.textContent = t('common.loading') + '…';
    try { localStorage.setItem(PENDING, new Date().toISOString()); } catch { /* ignore */ }
    const r = await sendMagicLink(email);
    msg.textContent = r.ok ? t('acct.sent', { email }) : t('acct.send_error');
  });
}
