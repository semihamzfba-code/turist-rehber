// Star ratings and optional comments for places. Members only; comments appear after the owner approves them (anonymously).
// Everything fails soft: if the table does not exist yet, nothing is shown.
import { rest, rpc, lastStatus, isSignedIn, userId } from './supa.js';
import { esc } from '../util.js';
import { icon } from './icons.js';

export const MIN_SHOW = 3; // an average is shown only from this many ratings
const MISSING = 'rev.missing';
let sum;

export async function loadSummary() {
  if (sum !== undefined) return sum;
  let at = 0;
  try { at = Number(localStorage.getItem(MISSING)) || 0; } catch { /* ignore */ }
  if (Date.now() - at < 2 * 3600 * 1000) return (sum = null);
  const r = await rpc('yer_puanlari');
  if (r === null) {
    if (lastStatus === 404) { try { localStorage.setItem(MISSING, String(Date.now())); } catch { /* ignore */ } }
    return (sum = null);
  }
  sum = Object.fromEntries(r.map((x) => [x.yer_id, { avg: Number(x.ortalama), n: Number(x.adet) }]));
  return sum;
}

const fmt = (n, lang) => new Intl.NumberFormat(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(n);

/** Fills every [data-rate] badge inside root with "★ 4,5 (12)" when there are enough ratings. */
export async function fillRatings(root, lang) {
  const els = [...root.querySelectorAll('[data-rate]')];
  if (!els.length) return;
  const s = await loadSummary();
  if (!s) return;
  for (const e of els) {
    const r = s[e.dataset.rate];
    if (r && r.n >= MIN_SHOW) { e.textContent = `★ ${fmt(r.avg, lang)} (${r.n})`; e.hidden = false; }
  }
}

const stars = (n) => `<span class="stars" aria-hidden="true">${[1, 2, 3, 4, 5].map((i) => icon('star', i <= Math.round(n) ? 'filled' : '')).join('')}</span>`;

export async function mount(box, id, { lang, t }) {
  const s = await loadSummary();
  if (!s || !box?.isConnected) return;
  const enc = encodeURIComponent(id);
  const [mine, comments] = await Promise.all([
    isSignedIn() ? rest(`degerlendirmeler?select=puan,yorum,onayli&yer_id=eq.${enc}&user_id=eq.${userId()}`) : null,
    rest(`degerlendirmeler?select=puan,yorum,created_at&yer_id=eq.${enc}&onayli=eq.true&yorum=not.is.null&order=created_at.desc&limit=20`),
  ]);
  if (!box.isConnected) return;
  const r = s[id];
  const my = mine && mine[0];
  let pick = my ? my.puan : 0;
  const draw = () => {
    box.innerHTML = `<section class="card rev" aria-labelledby="rev-h"><h2 class="ct" id="rev-h">${icon('star')} ${esc(t('rev.title'))}</h2>
      <p class="rev-sum">${r && r.n >= MIN_SHOW ? `${stars(r.avg)} <b>${esc(t('rev.avg', { avg: fmt(r.avg, lang), n: r.n }))}</b>` : esc(t('rev.none'))}</p>
      ${isSignedIn() ? `<form id="rev-f"><p class="foot">${esc(my ? t('rev.your') : t('rev.rate_this'))}</p>
        <div class="starpick" role="group" aria-label="${esc(t('rev.rate_this'))}">${[1, 2, 3, 4, 5].map((i) => `<button type="button" class="star-btn" data-v="${i}" aria-pressed="${i === pick}" aria-label="${esc(t('rev.stars', { n: i }))}">${icon('star', i <= pick ? 'filled' : '')}</button>`).join('')}</div>
        <label class="sr" for="rev-c">${esc(t('rev.comment_ph'))}</label>
        <textarea id="rev-c" rows="3" maxlength="500" placeholder="${esc(t('rev.comment_ph'))}">${esc(my?.yorum || '')}</textarea>
        <button class="btn" type="submit">${esc(t('rev.submit'))}</button>
        <p class="foot" id="rev-m" role="status"></p><p class="foot">${esc(t('rev.moderation'))}</p></form>`
      : `<p class="foot">${esc(t('rev.login'))}</p><a class="btn secondary" href="#/account">${esc(t('acct.title'))}</a>`}
      ${comments && comments.length ? `<h3>${esc(t('rev.comments'))}</h3>${comments.map((c) => `<div class="rev-c">${stars(c.puan)}<p>${esc(c.yorum)}</p><p class="foot">${esc(t('rev.visitor'))} · ${esc(new Date(c.created_at).toLocaleDateString(lang))}</p></div>`).join('')}` : ''}
    </section>`;
    box.querySelectorAll('.star-btn').forEach((b) => b.addEventListener('click', () => { pick = Number(b.dataset.v); const c = box.querySelector('#rev-c').value; draw(); box.querySelector('#rev-c').value = c; }));
    box.querySelector('#rev-f')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const m = box.querySelector('#rev-m');
      if (!pick) { m.textContent = t('rev.pick'); return; }
      const yorum = box.querySelector('#rev-c').value.trim().slice(0, 500) || null;
      const res = await rest('degerlendirmeler?on_conflict=yer_id,user_id', { method: 'POST', prefer: 'resolution=merge-duplicates,return=minimal', body: { yer_id: id, user_id: userId(), puan: pick, yorum, dil: lang, onayli: false, updated_at: new Date().toISOString() } });
      m.textContent = res === null ? t('rev.error') : t('rev.thanks');
    });
  };
  draw();
}
