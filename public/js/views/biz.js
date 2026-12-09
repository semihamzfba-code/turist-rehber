import { esc, loc } from '../util.js';
import { icon } from '../lib/icons.js';
import { defaultCity } from '../data.js';
import { loadBusinesses, bt, first, lines, levelText, track, waUrl, telUrl, dirUrl, igUrl, webUrl, digits, makeCode } from '../lib/biz.js';
import { rest, isSignedIn, userId } from '../lib/supa.js';
import { skeleton } from '../lib/ui.js';

const KIND = { restaurants: 'restoran', tours: 'tur' };

const bphoto = (url, cls = '') => `<span class="ph ${cls}">${icon('image')}${url ? `<img src="${esc(url)}" alt="" loading="lazy" decoding="async">` : ''}</span>`;

export function bizCard(b, lang, t, level = 3) {
  const sub = b.tur === 'restoran' ? [b.semt, b.mutfak].filter(Boolean).join(' · ') : [b.sure, b.semt].filter(Boolean).join(' · ');
  return `<a class="pcard biz" href="#/biz/${esc(b.id)}">${bphoto(first(b))}<span class="pbody">
    <span class="tags"><span class="badge partner">${esc(t('biz.badge'))}</span>${b.tur === 'restoran' && b.fiyat_seviyesi ? `<span class="badge">${esc(levelText(b.fiyat_seviyesi))}</span>` : ''}${bt(b.uye_indirimi, lang) ? `<span class="badge sponsor">${esc(t('disc.title'))}</span>` : ''}</span>
    <h${level}>${esc(b.ad)}</h${level}>${sub ? `<p class="oz">${esc(sub)}</p>` : ''}</span></a>`;
}

export async function render(el, route, ctx) {
  el.innerHTML = skeleton();
  if (route.name === 'biz') return detail(el, route.params[0], ctx);
  const { lang, t, stale } = ctx;
  const kind = KIND[route.name];
  const [city, data] = await Promise.all([defaultCity(), loadBusinesses()]);
  if (stale()) return;
  const list = data.list.filter((b) => b.tur === kind && b.sehir === city).sort((a, b) => (b.one_cikan - a.one_cikan) || (a.sira - b.sira));
  el.innerHTML = `
    <h1>${esc(t(kind === 'restoran' ? 'home.restaurants' : 'home.tours'))}</h1>
    <p class="lead">${esc(t(kind === 'restoran' ? 'biz.intro.restaurant' : 'biz.intro.tour'))}</p>
    ${data.cached ? `<p class="note">${esc(t('biz.offline'))}</p>` : ''}
    ${list.length ? `<div class="plist">${list.map((b) => bizCard(b, lang, t, 2)).join('')}</div>` : `<p class="empty">${esc(t('biz.empty'))}</p>`}
    <p class="foot">${esc(t('home.disclaimer'))}</p>`;
}

async function detail(el, id, { lang, t, stale }) {
  const data = await loadBusinesses();
  if (stale()) return;
  const b = data.list.find((x) => x.id === id);
  if (!b) throw Object.assign(new Error('not found'), { notFound: true });
  track(b.id, 'goruntuleme');
  const isTour = b.tur === 'tur';
  const photos = (b.fotograflar || []).slice(0, 6);
  const tile = (ic, label, body) => (body ? `<div class="info"><span class="info-ic">${icon(ic)}</span><div><h2 class="ct">${esc(label)}</h2><p class="multi">${esc(body)}</p></div></div>` : '');
  const price = isTour && b.fiyat ? `${t('biz.price_from', { price: `${new Intl.NumberFormat(lang).format(b.fiyat)} ${b.fiyat_para || 'EUR'}` })}${b.fiyat_tarihi ? ` (${t('biz.price_date', { date: b.fiyat_tarihi })})` : ''}` : '';
  const hasWa = digits(b.whatsapp).length >= 8;
  const hasTel = digits(b.telefon).length >= 6;
  const disc = bt(b.uye_indirimi, lang);
  el.innerHTML = `
    <a class="back" href="#/${isTour ? 'tours' : 'restaurants'}">${icon('arrow-left')} ${esc(t(isTour ? 'home.tours' : 'home.restaurants'))}</a>
    <div class="gallery" role="group" aria-label="${esc(b.ad)}">${photos.length ? photos.map((u) => bphoto(u, 'g-item')).join('') : bphoto('', 'g-item')}</div>
    <h1>${esc(b.ad)}</h1>
    <p><span class="badge partner">${esc(t('biz.badge'))}</span>${b.semt ? `<span class="badge">${esc(b.semt)}</span>` : ''}${b.kategori ? `<span class="badge">${esc(b.kategori)}</span>` : ''}${!isTour && b.fiyat_seviyesi ? `<span class="badge">${esc(levelText(b.fiyat_seviyesi))}</span>` : ''}</p>
    <p class="multi">${esc(bt(b.aciklama, lang))}</p>
    ${price ? `<p class="result">${esc(price)}</p>` : ''}
    <div class="actions three" id="biz-actions">
      ${hasWa ? `<button type="button" class="btn" id="res-open">${icon('message-circle')}${esc(t('biz.reserve'))}</button>` : ''}
      ${hasTel ? `<a class="btn secondary" id="b-call" href="${telUrl(b.telefon)}">${icon('phone')}${esc(t('biz.call'))}</a>` : ''}
      ${b.lat != null && b.lng != null ? `<a class="btn secondary" id="b-dir" href="${dirUrl(b)}" target="_blank" rel="noopener">${icon('navigation')}${esc(t('biz.directions'))}</a>` : ''}
      ${hasWa ? `<a class="btn secondary" id="b-ask" href="${waUrl(b.whatsapp, `${t('ask.msg_tr', { biz: b.ad })}\n\n${t('ask.msg', { biz: b.ad })}`)}" target="_blank" rel="noopener">${icon('circle-help')}${esc(t('biz.ask'))}</a>` : ''}
    </div>
    ${!hasWa && !hasTel ? `<p class="note">${esc(t('biz.no_contact'))}</p>` : ''}
    <div id="res-form"></div>
    <div id="disc-box">${disc ? discBlock(b, disc, t) : ''}</div>
    <div class="infos">
      ${isTour ? `${tile('clock', t('biz.duration'), b.sure)}${tile('calendar', t('biz.departures'), b.kalkis_saatleri)}${tile('map-pin', t('biz.pickup'), b.toplama_bolgeleri)}
        ${tile('check', t('biz.includes'), lines(bt(b.dahil, lang)).join('\n'))}${tile('x', t('biz.excludes'), lines(bt(b.haric, lang)).join('\n'))}${tile('shield-alert', t('biz.cancel'), bt(b.iptal_kosulu, lang))}`
      : `${tile('utensils', t('biz.cuisine'), b.mutfak)}${tile('clock', t('biz.hours'), b.calisma_saatleri)}${tile('chef-hat', t('biz.signature'), lines(b.one_cikan_yemekler).join('\n'))}`}
    </div>
    <div class="actions">
      ${b.instagram ? `<a class="btn secondary" href="${esc(igUrl(b.instagram))}" target="_blank" rel="noopener nofollow">${icon('camera')}${esc(t('biz.instagram'))}</a>` : ''}
      ${b.web ? `<a class="btn secondary" href="${esc(webUrl(b.web))}" target="_blank" rel="noopener nofollow">${icon('globe')}${esc(t('biz.website'))}</a>` : ''}
    </div>
    <p class="note">${esc(t('home.disclaimer'))}</p>`;

  el.querySelector('#b-call')?.addEventListener('click', () => track(b.id, 'arama'));
  el.querySelector('#b-dir')?.addEventListener('click', () => track(b.id, 'yol_tarifi'));
  el.querySelector('#b-ask')?.addEventListener('click', () => track(b.id, 'bilgi'));
  el.querySelector('#res-open')?.addEventListener('click', () => reservation(el.querySelector('#res-form'), b, lang, t));
  wireDiscount(el.querySelector('#disc-box'), b, t);
}

function discBlock(b, text, t) {
  return `<div class="card disc"><h2 class="ct">${icon('ticket-percent')} ${esc(t('disc.title'))}</h2><p>${esc(text)}</p><div id="disc-act"></div></div>`;
}

async function wireDiscount(box, b, t) {
  const act = box.querySelector('#disc-act');
  if (!act) return;
  if (!isSignedIn()) { act.innerHTML = `<p class="foot">${esc(t('disc.login'))}</p><a class="btn secondary" href="#/account">${esc(t('acct.title'))}</a>`; return; }
  const show = (r) => {
    act.innerHTML = `<p class="foot">${esc(t('disc.your_code'))}</p><p class="code">${esc(r.kod)}</p>${r.kullanildi_at ? `<p class="note">${esc(t('disc.used'))}</p>` : `<p class="foot">${esc(t('disc.show'))}</p>`}`;
  };
  const mine = await rest(`uye_indirimleri?select=kod,kullanildi_at&isletme_id=eq.${b.id}&user_id=eq.${userId()}`);
  if (mine && mine[0]) return show(mine[0]);
  act.innerHTML = `<button type="button" class="btn" id="disc-get">${esc(t('disc.get'))}</button>`;
  act.querySelector('#disc-get').addEventListener('click', async () => {
    const row = { isletme_id: b.id, user_id: userId(), kod: makeCode() };
    const r = await rest('uye_indirimleri', { method: 'POST', body: row, prefer: 'return=representation' });
    if (r && r[0]) show(r[0]); else act.insertAdjacentHTML('beforeend', `<p class="note" role="alert">${esc(t('disc.error'))}</p>`);
  });
}

function reservation(box, b, lang, t) {
  const isTour = b.tur === 'tur';
  const today = new Date().toISOString().slice(0, 10);
  box.innerHTML = `<form class="form" id="rf"><h2 class="ct">${esc(t('res.title'))}</h2>
    <label for="rf-date">${esc(t('res.date'))}</label><input id="rf-date" type="date" min="${today}" value="${today}" required>
    <label for="rf-time">${esc(t('res.time'))}</label><input id="rf-time" type="${isTour ? 'text' : 'time'}" value="${isTour ? '' : '20:00'}" ${isTour ? `placeholder="${esc((b.kalkis_saatleri || '').split('\n')[0] || '')}"` : ''}>
    <label for="rf-n">${esc(t('res.people'))}</label><input id="rf-n" type="number" inputmode="numeric" min="1" max="50" value="2" required>
    <label for="rf-name">${esc(t('res.name'))}</label><input id="rf-name" type="text" autocomplete="name" required>
    <h3>${esc(t('res.preview'))}</h3>
    <p class="foot">${esc(t('res.tr_label'))}</p><textarea class="preview" id="rf-tr" rows="4" readonly></textarea>
    ${lang === 'tr' ? '' : `<p class="foot">${esc(t('res.own_label'))}</p><textarea class="preview" id="rf-own" rows="4" readonly></textarea>`}
    <a class="btn" id="rf-send" href="#" target="_blank" rel="noopener">${icon('message-circle')}${esc(t('res.send'))}</a>
    <p class="foot">${esc(t('res.note'))}</p></form>`;
  const $ = (s) => box.querySelector(s);
  const build = () => {
    const key = isTour ? 'res.msg_tour' : 'res.msg';
    const vars = (l) => ({ biz: b.ad, people: $('#rf-n').value || '2', date: new Date($('#rf-date').value + 'T12:00:00').toLocaleDateString(l, { day: 'numeric', month: 'long', year: 'numeric' }), time: $('#rf-time').value || '-', name: $('#rf-name').value || '…' });
    const tr = t(key + '_tr', vars('tr-TR'));
    const own = t(key, vars(lang));
    $('#rf-tr').value = tr;
    if ($('#rf-own')) $('#rf-own').value = own;
    $('#rf-send').href = waUrl(b.whatsapp, lang === 'tr' ? tr : `${tr}\n\n${own}`);
  };
  box.querySelectorAll('input').forEach((i) => i.addEventListener('input', build));
  build();
  $('#rf-send').addEventListener('click', (e) => {
    if (!$('#rf-name').value.trim() || !$('#rf').reportValidity()) { e.preventDefault(); return; }
    track(b.id, 'whatsapp'); track(b.id, 'rezervasyon');
  });
  box.scrollIntoView({ behavior: 'smooth', block: 'start' });
  $('#rf-name').focus({ preventScroll: true });
}
