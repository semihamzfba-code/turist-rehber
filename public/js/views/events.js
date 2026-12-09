import { esc, loc } from '../util.js';
import { icon } from '../lib/icons.js';
import { rest } from '../lib/supa.js';
import { defaultCity, loadCities } from '../data.js';
import { makeIcs, rangeFor, inRange, iso } from '../lib/ics.js';

const CATS = ['konser', 'festival', 'spor', 'sergi', 'pazar'];
const CACHE = 'events.v1';

async function loadEvents() {
  const rows = await rest(`etkinlikler?select=*&aktif=eq.true&bitis=gte.${iso(new Date())}&order=baslangic.asc,saat.asc.nullsfirst&limit=300`);
  if (Array.isArray(rows)) { try { localStorage.setItem(CACHE, JSON.stringify({ at: Date.now(), rows })); } catch { /* ignore */ } return { rows, cached: false }; }
  try { const c = JSON.parse(localStorage.getItem(CACHE)); if (c && Array.isArray(c.rows)) return { rows: c.rows, cached: true }; } catch { /* ignore */ }
  return { rows: null, cached: false };
}

const fmtDate = (d, lang) => new Date(`${d}T12:00:00`).toLocaleDateString(lang, { day: 'numeric', month: 'short' });
const when = (e, lang) => `${e.baslangic === e.bitis ? fmtDate(e.baslangic, lang) : `${fmtDate(e.baslangic, lang)} – ${fmtDate(e.bitis, lang)}`}${e.saat ? ` · ${e.saat}` : ''}`;

export async function render(el, route, ctx) {
  const { t, stale } = ctx;
  const [{ rows, cached }, cities, city] = await Promise.all([loadEvents(), loadCities(), defaultCity()]);
  if (stale()) return;
  const cname = Object.fromEntries(cities.cities.map((c) => [c.id, c.name]));
  if (route.name === 'event') return detail(el, rows, route.params[0], cname, ctx);
  return list(el, rows, cached, cname, city, ctx);
}

function list(el, rows, cached, cname, city, { lang, t }) {
  const st = { tab: 'week', cat: '', all: false };
  const draw = () => {
    const r = rangeFor(st.tab);
    const shown = (rows || []).filter((e) => inRange(e, r) && (!st.cat || e.kategori === st.cat) && (st.all || e.sehir === city));
    el.innerHTML = `<h1>${icon('calendar')} ${esc(t('events.title'))}</h1>
      <div class="chips" role="group" aria-label="${esc(t('events.period'))}">${['today', 'week', 'month'].map((k) => `<button type="button" class="chip" data-tab="${k}" aria-pressed="${st.tab === k}">${esc(t('events.' + k))}</button>`).join('')}</div>
      <div class="chips" role="group" aria-label="${esc(t('events.category'))}"><button type="button" class="chip" data-cat="" aria-pressed="${st.cat === ''}">${esc(t('common.all'))}</button>${CATS.map((c) => `<button type="button" class="chip" data-cat="${c}" aria-pressed="${st.cat === c}">${esc(t('events.cat.' + c))}</button>`).join('')}</div>
      <label class="check"><input type="checkbox" id="ev-all"${st.all ? ' checked' : ''}> ${esc(t('events.all_cities'))}</label>
      ${cached ? `<p class="note">${esc(t('events.offline'))}</p>` : ''}
      ${rows === null ? `<p class="note">${esc(t('events.unavailable'))}</p>` : shown.length ? `<div class="plist">${shown.map((e) => card(e, lang, t, cname)).join('')}</div>` : `<p class="empty">${esc(t('events.none'))}</p>`}
      <p class="foot">${esc(t('events.disclaimer'))}</p>`;
    el.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => { st.tab = b.dataset.tab; draw(); el.querySelector(`[data-tab="${st.tab}"]`).focus(); }));
    el.querySelectorAll('[data-cat]').forEach((b) => b.addEventListener('click', () => { st.cat = b.dataset.cat; draw(); el.querySelector(`[data-cat="${st.cat}"]`).focus(); }));
    el.querySelector('#ev-all').addEventListener('change', (e) => { st.all = e.target.checked; draw(); el.querySelector('#ev-all').focus(); });
  };
  draw();
}

function card(e, lang, t, cname) {
  return `<a class="pcard" href="#/event/${esc(e.id)}">${e.fotograf ? `<span class="ph"><img src="${esc(e.fotograf)}" alt="" loading="lazy"></span>` : `<span class="ph ph-fallback" aria-hidden="true">${icon('calendar')}</span>`}
    <span class="pbody"><h2>${esc(e.ad)}</h2><p class="oz">${esc(when(e, lang))}${e.mekan ? ' · ' + esc(e.mekan) : ''}</p>
    <span class="tags"><span class="badge">${esc(t('events.cat.' + e.kategori))}</span>${e.ornek ? `<span class="badge warn">${esc(t('events.sample'))}</span>` : ''}<span class="badge">${esc(loc(cname[e.sehir] || e.sehir, lang))}</span></span></span></a>`;
}

function detail(el, rows, id, cname, { lang, t }) {
  const e = (rows || []).find((x) => x.id === id);
  if (!e) { el.innerHTML = `<a class="back" href="#/events">${icon('arrow-left')} ${esc(t('events.title'))}</a><p class="note">${esc(t('events.gone'))}</p>`; return; }
  const desc = loc(e.aciklama, lang) || e.aciklama?.en || '';
  el.innerHTML = `<a class="back" href="#/events">${icon('arrow-left')} ${esc(t('events.title'))}</a>
    ${e.fotograf ? `<div class="gallery"><img class="g-item" src="${esc(e.fotograf)}" alt="" loading="lazy"></div>` : ''}
    <h1>${esc(e.ad)}</h1>
    <p><span class="badge">${esc(t('events.cat.' + e.kategori))}</span> ${e.ornek ? `<span class="badge warn">${esc(t('events.sample'))}</span>` : ''}</p>
    <div class="card"><p>${icon('calendar')} <b>${esc(when(e, lang))}</b></p>${e.mekan ? `<p>${icon('map-pin')} ${esc(e.mekan)}, ${esc(loc(cname[e.sehir] || e.sehir, lang))}</p>` : ''}</div>
    ${desc ? `<p>${esc(desc)}</p>` : ''}
    <p class="foot">${esc(t('events.verify'))}</p>
    <div class="stack">
      <button type="button" class="btn" id="ev-ics">${icon('calendar')}${esc(t('events.add_cal'))}</button>
      <button type="button" class="btn secondary" id="ev-share">${icon('share-2')}${esc(t('events.share'))}</button>
      ${Number.isFinite(e.lat) && Number.isFinite(e.lng) ? `<a class="btn secondary" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${e.lat},${e.lng}">${icon('navigation')}${esc(t('place.directions'))}</a>` : ''}
      ${e.resmi_link ? `<a class="btn secondary" target="_blank" rel="noopener" href="${esc(e.resmi_link)}">${icon('external-link')}${esc(t('events.official'))}</a>` : ''}
      ${e.bilet_link ? `<a class="btn secondary" target="_blank" rel="noopener" href="${esc(e.bilet_link)}">${icon('ticket')}${esc(t('events.tickets'))}</a>` : ''}
    </div><p class="foot" id="ev-msg" role="status"></p>`;
  el.querySelector('#ev-ics').addEventListener('click', () => {
    const blob = new Blob([makeIcs(e, desc)], { type: 'text/calendar;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `${e.id}.ics`; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  });
  el.querySelector('#ev-share').addEventListener('click', async () => {
    const url = `${location.origin}${location.pathname}#/event/${e.id}`;
    const data = { title: e.ad, text: `${e.ad} – ${when(e, lang)}`, url };
    try { if (navigator.share) { await navigator.share(data); return; } await navigator.clipboard.writeText(url); el.querySelector('#ev-msg').textContent = t('events.copied'); } catch { /* cancelled */ }
  });
}
