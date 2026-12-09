// Multi-criteria star ratings for sights (members only, no text comments). Everything fails soft:
// if the table/functions do not exist yet, nothing is shown.
import { rest, rpc, lastStatus, isSignedIn, userId } from './supa.js';
import { esc } from '../util.js';
import { icon } from './icons.js';

export const CRITERIA = ['manzara', 'deger', 'temizlik', 'ulasim', 'sakin'];
export const MIN_SHOW = 5; // an average is shown only from this many ratings (enforced by the database too)
const MISSING = 'rev.missing2';
let sum;

export async function loadSummary() {
  if (sum !== undefined) return sum;
  let at = 0;
  try { at = Number(localStorage.getItem(MISSING)) || 0; } catch { /* ignore */ }
  if (Date.now() - at < 2 * 3600 * 1000) return (sum = null);
  const r = await rpc('yer_puan_ozeti');
  if (r === null) {
    if (lastStatus === 404) { try { localStorage.setItem(MISSING, String(Date.now())); } catch { /* ignore */ } }
    return (sum = null);
  }
  const num = (v) => (v === null || v === undefined ? null : Number(v));
  sum = Object.fromEntries(r.map((x) => [x.yer_id, { n: Number(x.adet), genel: num(x.genel), ...Object.fromEntries(CRITERIA.map((c) => [c, num(x[c])])) }]));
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
    if (r && r.genel !== null) { e.textContent = `★ ${fmt(r.genel, lang)} (${r.n})`; e.hidden = false; }
  }
}

const stars = (n) => `<span class="stars" aria-hidden="true">${[1, 2, 3, 4, 5].map((i) => icon('star', i <= Math.round(n) ? 'filled' : '')).join('')}</span>`;

/** Criteria that apply to a place: the value-for-money one is skipped for places with free entry. */
export const criteriaFor = (place) => CRITERIA.filter((c) => !(c === 'deger' && place?.entry?.fee === 'free'));

export async function mount(box, place, { lang, t }) {
  const id = place.id;
  const s = await loadSummary();
  if (!s || !box?.isConnected) return;
  const crit = criteriaFor(place);
  const mine = isSignedIn() ? await rest(`puanlar?select=${CRITERIA.join(',')}&yer_id=eq.${encodeURIComponent(id)}&user_id=eq.${userId()}`) : null;
  if (!box.isConnected) return;
  const r = s[id];
  const my = (mine && mine[0]) || null;
  const pick = Object.fromEntries(crit.map((c) => [c, my?.[c] || 0]));
  const draw = (msg = '') => {
    box.innerHTML = `<section class="card rev" aria-labelledby="rev-h"><h2 class="ct" id="rev-h">${icon('star')} ${esc(t('rev.title'))}</h2>
      ${r && r.genel !== null ? `<p class="rev-big"><b>★ ${esc(fmt(r.genel, lang))}</b> · ${esc(t('rev.count', { n: r.n }))}</p>` : `<p class="foot">${esc(t('rev.none', { min: MIN_SHOW }))}</p>`}
      ${r ? crit.filter((c) => r[c] !== null).map((c) => `<div class="rev-bar"><span class="rb-l">${esc(t('rev.c.' + c))}</span><span class="rb-t" role="img" aria-label="${esc(t('rev.c.' + c))}: ${esc(fmt(r[c], lang))} / 5"><span style="width:${Math.round((r[c] / 5) * 100)}%"></span></span><b class="rb-v">${esc(fmt(r[c], lang))}</b></div>`).join('') : ''}
      ${isSignedIn() ? `<form id="rev-f"><h3>${esc(my ? t('rev.your') : t('rev.rate_this'))}</h3><p class="foot">${esc(t('rev.hint'))}</p>
        ${crit.map((c) => `<div class="rev-row"><span class="rb-l" id="rl-${c}">${esc(t('rev.c.' + c))}${c === 'sakin' ? ` <span class="foot">(${esc(t('rev.sakin_hint'))})</span>` : ''}</span>
          <div class="starpick" role="group" aria-labelledby="rl-${c}">${[1, 2, 3, 4, 5].map((i) => `<button type="button" class="star-btn" data-c="${c}" data-v="${i}" aria-pressed="${i === pick[c]}" aria-label="${esc(t('rev.c.' + c))}: ${esc(t('rev.stars', { n: i }))}">${icon('star', i <= pick[c] ? 'filled' : '')}</button>`).join('')}</div></div>`).join('')}
        <button class="btn" type="submit">${esc(t('rev.submit'))}</button>
        <p class="foot" id="rev-m" role="status">${esc(msg)}</p></form>`
      : `<p class="foot">${esc(t('rev.login'))}</p><a class="btn secondary" href="#/account">${esc(t('acct.title'))}</a>`}
    </section>`;
    box.querySelectorAll('.star-btn').forEach((b) => b.addEventListener('click', () => {
      const c = b.dataset.c; const v = Number(b.dataset.v);
      pick[c] = pick[c] === v ? 0 : v; // tapping the chosen star again clears that row
      draw(); box.querySelector(`.star-btn[data-c="${c}"][data-v="${v}"]`)?.focus();
    }));
    box.querySelector('#rev-f')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!crit.some((c) => pick[c])) { box.querySelector('#rev-m').textContent = t('rev.pick'); return; }
      const body = { yer_id: id, user_id: userId(), ...Object.fromEntries(CRITERIA.map((c) => [c, pick[c] || null])) };
      const res = await rest('puanlar?on_conflict=yer_id,user_id', { method: 'POST', prefer: 'resolution=merge-duplicates,return=minimal', body });
      box.querySelector('#rev-m').textContent = res === null ? t(lastStatus === 400 || lastStatus === 409 ? 'rev.slow' : 'rev.error') : t('rev.thanks');
    });
  };
  draw();
}
