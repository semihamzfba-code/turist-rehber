// Admin: content and photo management (Turkish on purpose; phone first: one column, big buttons, few steps).
// Photos: city -> type -> item -> photos. Texts: city -> type -> item -> edit, plus adding new foods/drinks/places.
import { esc, loc } from '../util.js';
import { getLang, t } from '../i18n.js';
import { loadCities, loadBaseFile, loadCityFile } from '../data.js';
import { loadLeaflet } from '../lib/leaflet.js';
import { rest, uploadPhoto, deletePhoto } from '../lib/supa.js';
import { toWebp } from './admin.js';
import { defPhoto, placeImg, photo } from '../lib/ui.js';
import { foodCardHtml, ALLERGENS } from './food.js';
import { placeCard } from '../lib/ui.js';
import { SOURCE_TYPES, getSources, adminEntries, izinOf, diffFields, cleanLoc, newId, canon } from '../lib/content.js';

const TURLER = [['yer', 'Gezilecek yerler'], ['yemek', 'Yemekler'], ['icecek', 'İçecekler'], ['rota', 'Hazır rotalar']];
const TNAME = Object.fromEntries(TURLER);
const LANGS = [['tr', 'Türkçe'], ['en', 'English'], ['de', 'Deutsch'], ['ru', 'Русский'], ['pl', 'Polski'], ['uk', 'Українська'], ['ar', 'العربية'], ['nl', 'Nederlands']];
const IZIN = [['izinli', 'İzinli'], ['serbest', 'Serbest lisans'], ['kontrol', 'Kontrol edilecek']];
const PLACE_CATS = [['history', 'Tarih'], ['nature', 'Doğa'], ['beach', 'Plaj'], ['museum', 'Müze'], ['neighborhood', 'Mahalle'], ['town', 'Kasaba'], ['activity', 'Aktivite']];
const FOOD_CATS = [['soup', 'Çorba'], ['main', 'Ana yemek'], ['meze', 'Meze'], ['dessert', 'Tatlı'], ['drink', 'İçecek'], ['breakfast', 'Kahvaltı'], ['street', 'Sokak lezzeti'], ['fruit', 'Meyve'], ['other', 'Diğer']];
const TAGS = [['vegetarian', 'Vejetaryen'], ['halal', 'Helal'], ['spicy', 'Acı'], ['glutenfree', 'Glütensiz']];
const ALLERGEN_TR = { sesame: 'Susam', nuts: 'Kuruyemiş', peanuts: 'Yer fıstığı', gluten: 'Gluten', dairy: 'Süt ürünleri', egg: 'Yumurta', fish: 'Balık', molluscs: 'Yumuşakçalar (ahtapot vb.)' };
const MAX_BYTES = 5 * 1024 * 1024; // per photo, also enforced by the storage bucket
const H = (title, nav) => `<h1>Yönetim</h1>${nav}${title ? `<h2>${esc(title)}</h2>` : ''}`;
const crumb = (href, label) => `<p><a class="back" href="${href}">← ${esc(label)}</a></p>`;
const big = (href, title, sub = '', badge = '') => `<a class="bigbtn" href="${href}"><span><strong>${esc(title)}</strong>${sub ? `<small>${esc(sub)}</small>` : ''}</span>${badge}</a>`;
const loadRows = async () => (await rest('icerik_fotograflari?select=*&order=sira.asc')) || null;
const nameTr = (x) => x.name?.tr || x.title?.tr || x.id;
const isDrink = (f) => f.category === 'drink';

async function itemsOf(city, tur) {
  if (tur === 'yer') return loadCityFile(city, 'places');
  if (tur === 'rota') return (await loadCityFile(city, 'routes')).map((r) => ({ ...r, id: r.pid })); // photos are keyed by the city-prefixed id
  const food = await loadCityFile(city, 'food');
  return food.filter((f) => (tur === 'icecek') === isDrink(f));
}
const defOf = async (tur, item, city) => {
  void city; // a route has only its own uploaded photos here; without any, the app shows its first stop's photo, else the placeholder
  return tur === 'rota' ? null : defPhoto(tur, item.id);
};

/** Items (place / route / food / drink) without any photo, over every listed city. Routes count as covered when their first stop has a photo. */
async function missingItems(rows) {
  const cities = await loadCities();
  const out = [];
  for (const c of cities.cities) {
    for (const tur of ['yer', 'rota', 'yemek', 'icecek']) {
      for (const x of await itemsOf(c.id, tur)) {
        const n = adminEntries(tur, x.id, await defOf(tur, x, c.id), rows || []).filter((e) => !e.hidden).length;
        const viaStop = tur === 'rota' && !n && !placeImg(x.stops?.[0]?.place).endsWith('/_none.webp');
        if (!n && !viaStop) out.push({ city: c.id, cname: c.name.tr, tur, x });
      }
    }
  }
  return out;
}
const missingCount = async () => { try { return (await missingItems(await loadRows())).length; } catch { return '?'; } };

async function missingList(el, [fc, ft], { stale }, nav) {
  const [rows, cities] = await Promise.all([loadRows(), loadCities()]);
  const all = await missingItems(rows);
  if (stale()) return;
  fc = fc && fc !== 'all' && cities.cities.some((c) => c.id === fc) ? fc : 'all';
  ft = TNAME[ft] ? ft : 'all';
  const shown = all.filter((a) => (fc === 'all' || a.city === fc) && (ft === 'all' || a.tur === ft));
  const chip = (href, label, on) => `<a class="chip" href="${href}" aria-pressed="${on}">${esc(label)}</a>`;
  const base = '#/admin/photos/missing';
  el.innerHTML = `${crumb('#/admin/content', 'İçerik yönetimi')}${H(`Fotoğraf yok (${shown.length})`, nav)}
    <div class="chips admin-nav" role="group" aria-label="Şehir">${chip(`${base}/all/${ft}`, 'Tüm şehirler', fc === 'all')}${cities.cities.map((c) => chip(`${base}/${c.id}/${ft}`, c.name.tr, fc === c.id)).join('')}</div>
    <div class="chips admin-nav" role="group" aria-label="Tür">${chip(`${base}/${fc}/all`, 'Tüm türler', ft === 'all')}${TURLER.map(([k, n]) => chip(`${base}/${fc}/${k}`, n, ft === k)).join('')}</div>
    <p class="foot">Rotada fotoğraf yoksa uygulama ilk durağın fotoğrafını gösterir; o da yoksa "Fotoğraf yakında" kartı çıkar.</p>
    <div class="bigs">${shown.map(({ city, cname, tur, x }) => big(`#/admin/photos/${city}/${tur}/${x.id}`, nameTr(x), `${cname} · ${TNAME[tur]} · ${x.id}`, '<span class="badge warn">Fotoğraf yok</span>')).join('') || '<p class="empty">Hepsinde fotoğraf var.</p>'}</div>`;
}

export async function hub(el, { stale }, nav) {
  const rows = await loadRows();
  if (stale()) return;
  const sources = getSources();
  const listed = new Set((await loadCities()).cities.map((c) => c.id));
  const own = rows ? rows.filter((r) => !r.varsayilan && r.izin === 'kontrol' && (!r.sehir || listed.has(r.sehir))).length : 0;
  const check = Object.entries(sources).filter(([k, s]) => !/^cities\//.test(k) && s.i === 'kontrol').length + own;
  el.innerHTML = `${H('İçerik ve fotoğraf yönetimi', nav)}
    ${rows === null ? '<p class="note">Veritabanına ulaşılamadı: supabase/guncelleme-004.sql çalıştırıldı mı? (Fotoğraf ve metin kaydı için gerekli.)</p>' : ''}
    <div class="bigs">
      ${big('#/admin/photos', 'Fotoğraflar', 'Şehir → tür → öğe: yükle, sırala, açıklama ve kaynak yaz')}
      ${big('#/admin/photos/missing', 'Fotoğraf yok', 'Fotoğrafı olmayan yer, rota, yemek ve içecekler (şehre ve türe göre süz)', `<span class="badge warn">${await missingCount()}</span>`)}
      ${big('#/admin/photos/check', 'Kontrol edilecek fotoğraflar', 'İzin durumu "Kontrol edilecek" olanlar', `<span class="badge warn">${check}</span>`)}
      ${big('#/admin/texts', 'Yemek, içecek ve yer metinleri', 'Mevcut metni düzenle, yeni ekle')}
    </div>`;
}

/** Steps 1-3 shared by photos and texts: city, type, item list. */
async function picker(el, mode, [city, tur], { stale }, nav) {
  const base = `#/admin/${mode}`;
  const cities = await loadCities();
  if (stale()) return null;
  if (!city || !cities.cities.some((c) => c.id === city)) { el.innerHTML = `${crumb('#/admin/content', 'İçerik yönetimi')}${H('Şehir seçin', nav)}<div class="bigs">${cities.cities.map((c) => big(`${base}/${c.id}`, c.name.tr)).join('')}</div>`; return null; }
  const cname = cities.cities.find((c) => c.id === city)?.name.tr || city;
  if (!tur) {
    const tt = mode === 'texts' ? TURLER.filter((x) => x[0] !== 'rota') : TURLER;
    el.innerHTML = `${crumb(base, 'Şehirler')}${H(`${cname}: ne yönetilecek?`, nav)}<div class="bigs">${tt.map(([k, n]) => big(`${base}/${city}/${k}`, n)).join('')}</div>`;
    return null;
  }
  return { cname, base };
}

export async function photos(el, params, ctx, nav) {
  const [city, tur, id, pk] = params;
  if (city === 'check') return checkList(el, ctx, nav);
  if (city === 'missing') return missingList(el, [tur, id], ctx, nav);
  const p = await picker(el, 'photos', params, ctx, nav);
  if (!p) return undefined;
  const [items, rows] = await Promise.all([itemsOf(city, tur), loadRows()]);
  if (ctx.stale()) return undefined;
  if (rows === null) { el.innerHTML = `${H('', nav)}<p class="note">Fotoğraf tablosuna ulaşılamadı. supabase/guncelleme-004.sql çalıştırıldı mı?</p>`; return undefined; }
  if (!id) {
    el.innerHTML = `${crumb(`${p.base}/${city}`, p.cname)}${H(`${p.cname}: ${TNAME[tur]}`, nav)}<input id="q" type="search" placeholder="Ara…" class="bigq"><div id="il" class="bigs"></div>`;
    const isFood = tur === 'yemek' || tur === 'icecek';
    const CATN = Object.fromEntries(FOOD_CATS);
    const draw = (q = '') => {
      const ql = q.toLowerCase();
      const list = items.filter((x) => nameTr(x).toLowerCase().includes(ql) || x.id.includes(ql)).map((x) => ({
        x, n: adminEntries(tur, x.id, tur === 'rota' ? null : defPhoto(tur, x.id), rows).filter((e) => !e.hidden).length }));
      const card = ({ x, n }) => big(`${p.base}/${city}/${tur}/${x.id}`, nameTr(x), `${isFood ? `${CATN[x.category] || ''} · ` : ''}${x.id} · ${n} fotoğraf`, n ? '' : '<span class="badge warn">Fotoğraf yok</span>');
      let html;
      if (isFood) { // foods and drinks: items without a photo first, then grouped by category
        const none = list.filter((r) => !r.n);
        const groups = FOOD_CATS.map(([k, label]) => [label, list.filter((r) => r.n && (r.x.category || 'other') === k)]).filter(([, g]) => g.length);
        html = `${none.length ? `<h3>Fotoğraf yok (${none.length})</h3>${none.map(card).join('')}` : ''}${groups.map(([label, g]) => `<h3>${esc(label)} (${g.length})</h3>${g.map(card).join('')}`).join('')}`;
      } else html = list.map(card).join('');
      el.querySelector('#il').innerHTML = html || '<p class="empty">Sonuç yok.</p>';
    };
    el.querySelector('#q').addEventListener('input', (e) => draw(e.target.value));
    draw(); return undefined;
  }
  const item = items.find((x) => x.id === id);
  if (!item) { el.innerHTML = `${H('', nav)}<p class="note">Öğe bulunamadı.</p>`; return undefined; }
  const def = await defOf(tur, item, city);
  if (pk) return photoForm(el, { city, tur, item, def, rows, pk }, ctx, nav);
  return itemPhotos(el, { city, tur, item, def, rows }, ctx, nav);
}

async function itemPhotos(el, o, ctx, nav) {
  const { city, tur, item } = o;
  const here = `#/admin/photos/${city}/${tur}/${item.id}`;
  let rows = o.rows;
  const draw = () => {
    const list = adminEntries(tur, item.id, o.def, rows);
    el.innerHTML = `${crumb(`#/admin/photos/${city}/${tur}`, TNAME[tur])}${H(nameTr(item), nav)}
      <p class="foot">İlk fotoğraf kapaktır. Sıralamak için tutacağı sürükleyin ya da ↑ ↓ kullanın.</p>
      <div id="plist">${list.map((e, i) => `<article class="card padm${e.hidden ? ' hid' : ''}" data-k="${e.key}">
        <div class="padm-top"><button type="button" class="drag" aria-label="Sürükle" title="Sürükle">⠿</button>
          <span class="ph pthumb">${e.thumb ? `<img src="${esc(e.thumb)}" alt="" loading="lazy">` : ''}</span>
          <div class="pinfo"><strong>${i === 0 && !e.hidden ? 'Kapak' : `${i + 1}. fotoğraf`}${e.isDefault ? ' · varsayılan' : ''}${e.hidden ? ' · GİZLİ' : ''}</strong>
          <span>${esc(e.row?.aciklama?.tr || '(açıklama yok)')}</span>
          <span class="foot">${esc(srcLabel(e))} · ${izinBadge(izinOf(e))}</span></div></div>
        <div class="row-actions big">
          <button type="button" class="chip big" data-a="up" ${i === 0 ? 'disabled' : ''} aria-label="Yukarı">↑</button>
          <button type="button" class="chip big" data-a="down" ${i === list.length - 1 ? 'disabled' : ''} aria-label="Aşağı">↓</button>
          <a class="chip big" href="${here}/${e.key}">Düzenle</a>
          ${e.isDefault ? `<button type="button" class="chip big" data-a="hide">${e.hidden ? 'Geri getir' : 'Gizle'}</button>` : '<button type="button" class="chip big" data-a="del">Sil</button>'}
        </div></article>`).join('') || '<p class="empty">Bu öğede fotoğraf yok.</p>'}</div>
      <p><a class="btn big" href="${here}/new">+ Fotoğraf ekle</a></p><p class="foot" id="pmsg" role="status"></p>`;
    wire();
  };
  const msg = (m) => { const n = el.querySelector('#pmsg'); if (n) n.textContent = m; };
  const persist = async (keys) => { // keys = display order; saves sira = 10, 20, 30…
    msg('Kaydediliyor…');
    const list = adminEntries(tur, item.id, o.def, rows);
    for (const [i, k] of keys.entries()) {
      const e = list.find((x) => x.key === k); const sira = (i + 1) * 10;
      if (!e || (e.row && e.row.sira === sira)) continue;
      const r = e.row ? await rest(`icerik_fotograflari?id=eq.${e.row.id}`, { method: 'PATCH', body: { sira }, prefer: 'return=representation' })
        : await rest('icerik_fotograflari', { method: 'POST', body: defaultRow(o, { sira }), prefer: 'return=representation' });
      if (!r) { msg('Kaydedilemedi.'); return false; }
    }
    rows = (await loadRows()) || rows; msg(''); draw(); return true;
  };
  const wire = () => {
    const keys = () => [...el.querySelectorAll('.padm')].map((a) => a.dataset.k);
    el.querySelectorAll('.padm').forEach((card) => {
      const k = card.dataset.k; const e = adminEntries(tur, item.id, o.def, rows).find((x) => x.key === k);
      card.querySelector('[data-a="up"]')?.addEventListener('click', () => { const a = keys(); const i = a.indexOf(k); if (i > 0) { [a[i - 1], a[i]] = [a[i], a[i - 1]]; persist(a); } });
      card.querySelector('[data-a="down"]')?.addEventListener('click', () => { const a = keys(); const i = a.indexOf(k); if (i < a.length - 1) { [a[i + 1], a[i]] = [a[i], a[i + 1]]; persist(a); } });
      card.querySelector('[data-a="hide"]')?.addEventListener('click', async () => {
        const body = { gizli: !e.hidden };
        const r = e.row ? await rest(`icerik_fotograflari?id=eq.${e.row.id}`, { method: 'PATCH', body, prefer: 'return=minimal' }) : await rest('icerik_fotograflari', { method: 'POST', body: defaultRow(o, body), prefer: 'return=minimal' });
        if (r === null) { msg('Kaydedilemedi.'); return; }
        rows = (await loadRows()) || rows; draw();
      });
      card.querySelector('[data-a="del"]')?.addEventListener('click', async () => {
        if (!confirm('Bu fotoğraf silinsin mi? Geri alınamaz.')) return;
        const r = await rest(`icerik_fotograflari?id=eq.${e.row.id}`, { method: 'DELETE', prefer: 'return=minimal' });
        if (r === null) { msg('Silinemedi.'); return; }
        if (e.row.url) await deletePhoto(e.row.url); if (e.row.thumb) await deletePhoto(e.row.thumb);
        rows = (await loadRows()) || rows; draw();
      });
      dragSort(card, el.querySelector('#plist'), () => persist(keys()));
    });
  };
  draw();
}

/** Touch/mouse drag on the handle: moves the card within the list, then calls `done`. */
function dragSort(card, list, done) {
  const h = card.querySelector('.drag');
  h.addEventListener('pointerdown', (ev) => {
    ev.preventDefault(); h.setPointerCapture(ev.pointerId); card.classList.add('dragging');
    const move = (e) => {
      const over = document.elementFromPoint(e.clientX, e.clientY)?.closest('.padm');
      if (over && over !== card && list.contains(over)) { const r = over.getBoundingClientRect(); list.insertBefore(card, e.clientY < r.top + r.height / 2 ? over : over.nextSibling); }
    };
    const up = () => { card.classList.remove('dragging'); h.removeEventListener('pointermove', move); h.removeEventListener('pointerup', up); h.removeEventListener('pointercancel', up); done(); };
    h.addEventListener('pointermove', move); h.addEventListener('pointerup', up); h.addEventListener('pointercancel', up);
  });
}

const srcLabel = (e) => { const k = e.row?.kaynak_turu || e.source?.t; return (SOURCE_TYPES.find((s) => s[0] === k) || [0, 'Kaynak yok'])[1]; };
const izinBadge = (i) => `<span class="badge${i === 'kontrol' ? ' warn' : ''}">${esc((IZIN.find((x) => x[0] === i) || [0, i])[1])}</span>`;

/** Row that stores the settings of the bundled default photo (source copied from the bundled source list). */
function defaultRow(o, extra = {}) {
  const s = o.def?.key ? getSources()[o.def.key] : null;
  const gtur = o.tur;
  return { tur: gtur, oge_id: o.item.id, sehir: o.city, varsayilan: true, kaynak_turu: s?.t || 'diger', kaynak_link: s?.l?.startsWith('https://') ? s.l : null, fotografci: s?.a || null, lisans: s?.lic || null, izin: s?.i || 'kontrol', ...extra };
}

async function photoForm(el, o, ctx, nav) {
  const { city, tur, item, rows, pk } = o;
  const here = `#/admin/photos/${city}/${tur}/${item.id}`;
  const isNew = pk === 'new';
  const list = adminEntries(tur, item.id, o.def, rows);
  const e = isNew ? { key: 'new', row: null, isDefault: false, source: null } : list.find((x) => x.key === pk);
  if (!e) { el.innerHTML = `${H('', nav)}<p class="note">Fotoğraf bulunamadı.</p>${crumb(here, 'Geri')}`; return; }
  const r = e.row || {};
  const s = e.isDefault && !e.row ? e.source : null;
  const v = { kaynak_turu: r.kaynak_turu || (s ? s.t : ''), kaynak_link: r.kaynak_link || s?.l || '', fotografci: r.fotografci || s?.a || '', lisans: r.lisans || s?.lic || '', izin: r.izin || (s ? s.i : 'kontrol') };
  const cap = r.aciklama || {};
  el.innerHTML = `${crumb(here, nameTr(item))}${H(isNew ? 'Yeni fotoğraf' : 'Fotoğrafı düzenle', nav)}
    <form id="pf" class="form" novalidate>
      ${isNew ? `<div class="bigs"><label class="bigbtn" for="f-cam"><strong>📷 Kamera ile çek</strong></label><label class="bigbtn" for="f-gal"><strong>🖼️ Galeriden seç</strong></label></div>
        <input id="f-cam" type="file" accept="image/*" capture="environment" hidden><input id="f-gal" type="file" accept="image/*" hidden>` : ''}
      <div id="pprev" class="pprev">${isNew ? '<p class="foot">Fotoğraf seçilmedi. En çok 5 MB; otomatik küçültülür ve WebP yapılır.</p>' : `<img src="${esc(e.src)}" alt="">`}</div>
      <h3>Açıklama (fotoğrafın altında görünür)</h3>
      <label for="c-tr">Türkçe *</label><input id="c-tr" maxlength="200" value="${esc(cap.tr || '')}">
      <label for="c-en">English *</label><input id="c-en" maxlength="200" value="${esc(cap.en || '')}">
      <details><summary>Diğer diller (boşsa İngilizce gösterilir)</summary>${LANGS.slice(2).map(([l, n]) => `<label for="c-${l}">${n}</label><input id="c-${l}" maxlength="200" value="${esc(cap[l] || '')}"${l === 'ar' ? ' dir="rtl"' : ''}>`).join('')}</details>
      <h3>Fotoğraf kaynağı *</h3>
      <label for="s-tur">Kaynak türü *</label><select id="s-tur"><option value="">Seçin…</option>${SOURCE_TYPES.map(([k, n]) => `<option value="${k}"${k === v.kaynak_turu ? ' selected' : ''}>${n}</option>`).join('')}</select>
      <p class="foot" id="s-ai" hidden>Uygulamada fotoğrafın köşesinde otomatik "Temsili görsel" etiketi görünür.</p>
      <label for="s-link">Kaynak linki (https://…)</label><input id="s-link" type="url" inputmode="url" value="${esc(v.kaynak_link)}">
      <label for="s-name">Fotoğrafçı adı</label><input id="s-name" maxlength="120" value="${esc(v.fotografci)}">
      <label for="s-lic">Lisans (örn. CC BY-SA 4.0)</label><input id="s-lic" maxlength="60" value="${esc(v.lisans)}">
      <label for="s-izin">İzin durumu *</label><select id="s-izin">${IZIN.map(([k, n]) => `<option value="${k}"${k === v.izin ? ' selected' : ''}>${n}</option>`).join('')}</select>
      <p class="foot" id="p-msg" role="status"></p>
      <button class="btn big" type="submit">Kaydet</button>
    </form>`;
  const $ = (q) => el.querySelector(q);
  const msg = (m) => { $('#p-msg').textContent = m; };
  const syncAi = () => { $('#s-ai').hidden = $('#s-tur').value !== 'yapay-zeka'; };
  $('#s-tur').addEventListener('change', syncAi); syncAi();
  let blobs = null;
  if (isNew) {
    const pick = async (ev) => {
      const f = ev.target.files[0]; if (!f) return;
      msg('Fotoğraf hazırlanıyor…');
      if (f.size > 40 * 1024 * 1024) { msg('Dosya çok büyük (en çok 40 MB okunur; sonuç 5 MB altına inmeli).'); return; }
      const [main, thumb] = [await toWebp(f, 1280, 0.8), await toWebp(f, 420, 0.72)];
      if (!main || !thumb) { msg('Fotoğraf okunamadı.'); return; }
      if (main.size > MAX_BYTES) { msg('Küçültülmüş fotoğraf bile 5 MB üstünde; daha küçük bir fotoğraf seçin.'); return; }
      blobs = { main, thumb };
      $('#pprev').innerHTML = `<img src="${URL.createObjectURL(main)}" alt=""><p class="foot">${(main.size / 1024).toFixed(0)} KB (WebP)</p>`; msg('');
      ev.target.value = '';
    };
    $('#f-cam').addEventListener('change', pick); $('#f-gal').addEventListener('change', pick);
  }
  $('#pf').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const caption = cleanLoc(Object.fromEntries(LANGS.map(([l]) => [l, $(`#c-${l}`).value])));
    if (!caption.tr || !caption.en) return msg('Türkçe ve İngilizce açıklama zorunlu.');
    if (!$('#s-tur').value) return msg('Kaynak türünü seçin (telif takibi için zorunlu).');
    const link = $('#s-link').value.trim();
    if (link && !/^https:\/\//i.test(link)) return msg('Kaynak linki https:// ile başlamalı.');
    if (isNew && !blobs) return msg('Önce bir fotoğraf seçin.');
    const body = { aciklama: caption, kaynak_turu: $('#s-tur').value, kaynak_link: link || null, fotografci: $('#s-name').value.trim() || null, lisans: $('#s-lic').value.trim() || null, izin: $('#s-izin').value };
    msg('Kaydediliyor…');
    let res;
    if (isNew) {
      const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const url = await uploadPhoto(blobs.main, `icerik/${tur}-${item.id}-${stamp}.webp`);
      const thumb = url && await uploadPhoto(blobs.thumb, `icerik/${tur}-${item.id}-${stamp}-s.webp`);
      if (!url || !thumb) return msg('Fotoğraf yüklenemedi (internet veya yönetici izni?).');
      const last = Math.max(0, ...list.map((x) => x.sira));
      res = await rest('icerik_fotograflari', { method: 'POST', body: { ...body, tur, oge_id: item.id, sehir: city, url, thumb, sira: last + 10 }, prefer: 'return=minimal' });
    } else if (e.row) res = await rest(`icerik_fotograflari?id=eq.${e.row.id}`, { method: 'PATCH', body, prefer: 'return=minimal' });
    else res = await rest('icerik_fotograflari', { method: 'POST', body: { ...defaultRow(o), ...body }, prefer: 'return=minimal' });
    if (res === null) return msg('Kaydedilemedi (alanları kontrol edin).');
    location.hash = here;
  });
}

async function checkList(el, { stale }, nav) {
  const [rows, cities] = await Promise.all([loadRows(), loadCities()]);
  if (stale()) return;
  const all = [];
  for (const c of cities.cities) {
    for (const tur of ['yer', 'yemek', 'icecek']) for (const x of await itemsOf(c.id, tur)) all.push({ city: c.id, cname: c.name.tr, tur, x });
  }
  const seen = new Set(); const out = [];
  for (const a of all) {
    const key = `${a.tur === 'yer' ? 'yer' : 'f'}:${a.x.id}`;
    if (seen.has(key)) continue; seen.add(key);
    for (const e of adminEntries(a.tur, a.x.id, defPhoto(a.tur, a.x.id), rows || [])) if (!e.hidden && izinOf(e) === 'kontrol') out.push({ ...a, e });
  }
  el.innerHTML = `${crumb('#/admin/content', 'İçerik yönetimi')}${H(`Kontrol edilecek fotoğraflar (${out.length})`, nav)}
    <p class="foot">Konusu/lisansı şüpheli olanlar. Düzenle → izin durumunu değiştirin ya da fotoğrafı değiştirin.</p>
    <div class="bigs">${out.map(({ city, cname, tur, x, e }) => `<a class="bigbtn" href="#/admin/photos/${city}/${tur}/${x.id}/${e.key}"><span class="ph pthumb">${e.thumb ? `<img src="${esc(e.thumb)}" alt="" loading="lazy">` : ''}</span><span><strong>${esc(nameTr(x))}</strong><small>${esc(cname)} · ${esc(TNAME[tur])} · ${esc(srcLabel(e))}</small></span></a>`).join('') || '<p class="empty">Kontrol edilecek fotoğraf yok.</p>'}</div>`;
}

// ---------------------------------------------------------------- texts

export async function texts(el, params, ctx, nav) {
  const [city, tur, id] = params;
  const p = await picker(el, 'texts', params, ctx, nav);
  if (!p) return undefined;
  if (tur === 'rota') { location.hash = `#/admin/texts/${city}`; return undefined; }
  const [items, edits] = await Promise.all([itemsOf(city, tur), rest(`icerik_ogeleri?select=id,oge_id,ozel,yayin&sehir=eq.${city}`)]);
  if (ctx.stale()) return undefined;
  if (edits === null) { el.innerHTML = `${H('', nav)}<p class="note">Veritabanına ulaşılamadı: supabase/guncelleme-004.sql çalıştırıldı mı?</p>`; return undefined; }
  if (!id) {
    const mark = (x) => { const r = edits.find((e) => e.oge_id === x.id); return r ? `<span class="badge ${r.ozel ? '' : 'warn'}">${r.ozel ? 'yeni' : 'değiştirildi'}</span>` : ''; };
    el.innerHTML = `${crumb(`${p.base}/${city}`, p.cname)}${H(`${p.cname}: ${TNAME[tur]}`, nav)}
      <p><a class="btn big" href="#/admin/texts/${city}/${tur}/new">+ Yeni ${tur === 'yer' ? 'gezi yeri' : tur === 'icecek' ? 'içecek' : 'yemek'} ekle</a></p>
      <div class="bigs">${items.map((x) => big(`#/admin/texts/${city}/${tur}/${x.id}`, nameTr(x), '', mark(x))).join('')}</div>`;
    return undefined;
  }
  return textForm(el, { city, tur, id, items, cname: p.cname }, ctx, nav);
}

async function textForm(el, o, { stale }, nav) {
  const { city, tur, id } = o;
  const isNew = id === 'new';
  const kind = tur === 'yer' ? 'places' : 'food';
  const back = `#/admin/texts/${city}/${tur}`;
  const baseList = await loadBaseFile(city, kind);
  const row = isNew ? null : ((await rest(`icerik_ogeleri?select=*&sehir=eq.${city}&oge_id=eq.${encodeURIComponent(id)}`)) || [])[0] || null;
  if (stale()) return;
  const base = isNew ? null : baseList.find((x) => x.id === id);
  const cur = isNew ? { name: {}, ozet: {}, summary: {}, description: {}, best_time: {}, category: tur === 'yer' ? 'town' : tur === 'icecek' ? 'drink' : 'main', entry: { fee: 'free', note: {} }, allergens: [], tags: [], vegetarian: false, coords: null } : o.items.find((x) => x.id === id);
  if (!cur) { el.innerHTML = `${H('', nav)}<p class="note">Öğe bulunamadı.</p>${crumb(back, 'Geri')}`; return; }
  const ml = (key, label, val, { req = false, rows = 3, max = 800 } = {}) => `<h3>${label}${req ? ' *' : ''}</h3>
    ${LANGS.map(([l, n], i) => `${i === 2 ? '<details><summary>Diğer diller (boşsa İngilizce gösterilir)</summary>' : ''}<label for="${key}-${l}">${n}${i < 2 && req ? ' *' : ''}</label>${rows > 1 ? `<textarea id="${key}-${l}" rows="${rows}" maxlength="${max}"${l === 'ar' ? ' dir="rtl"' : ''}>${esc(val?.[l] || '')}</textarea>` : `<input id="${key}-${l}" maxlength="${max}" value="${esc(val?.[l] || '')}"${l === 'ar' ? ' dir="rtl"' : ''}>`}`).join('')}</details>`;
  const cats = tur === 'yer' ? PLACE_CATS : FOOD_CATS.filter((c) => (tur === 'icecek') === (c[0] === 'drink'));
  const price = cur.price || {};
  el.innerHTML = `${crumb(back, TNAME[tur])}${H(isNew ? 'Yeni ekle' : `Düzenle: ${nameTr(cur)}`, nav)}
    ${row && !row.ozel ? '<p class="note">Bu öğenin metni değiştirilmiş. "Varsayılana dön" ile uygulamadaki ilk haline dönebilirsiniz.</p>' : ''}
    <form id="tf" class="form" novalidate>
      ${ml('name', 'Ad', cur.name, { req: true, rows: 1, max: 140 })}
      <label for="t-cat">Kategori *</label><select id="t-cat">${cats.map(([k, n]) => `<option value="${k}"${k === cur.category ? ' selected' : ''}>${n}</option>`).join('')}</select>
      ${ml('ozet', 'Kısa özet', cur.ozet, { req: tur === 'yer', rows: 2, max: 160 })}
      ${tur === 'yer' ? ml('summary', 'Açıklama', cur.summary, { req: true, rows: 5, max: 1500 }) : ml('description', 'Açıklama', cur.description, { req: true, rows: 5, max: 1500 })}
      ${tur === 'yer' ? `${ml('best_time', 'En iyi zaman', cur.best_time, { rows: 2, max: 300 })}
        <label for="t-fee">Giriş</label><select id="t-fee"><option value="free"${cur.entry?.fee === 'free' ? ' selected' : ''}>Ücretsiz</option><option value="paid"${cur.entry?.fee === 'paid' ? ' selected' : ''}>Ücretli</option></select>
        ${ml('entry', 'Giriş bilgisi (yaklaşık; kesin değilse "yerinde kontrol edin" yazın)', cur.entry?.note, { rows: 2, max: 300 })}
        <h3>Konum</h3><p class="foot">Haritaya dokunarak işaretleyin.</p><div id="t-pick" class="hmap"></div><p class="foot" id="t-co"></p>`
    : `<h3>Etiketler</h3><div class="checks">${TAGS.map(([k, n]) => `<label class="check"><input type="checkbox" data-tag="${k}"${(k === 'vegetarian' ? cur.vegetarian : (cur.tags || []).includes(k)) ? ' checked' : ''}> ${n}</label>`).join('')}</div>
      <h3>Alerjenler</h3><div class="checks">${ALLERGENS.map((a) => `<label class="check"><input type="checkbox" data-al="${a}"${(cur.allergens || []).includes(a) ? ' checked' : ''}> ${ALLERGEN_TR[a]}</label>`).join('')}</div>
      <h3>Yaklaşık fiyat (isteğe bağlı)</h3>
      <div class="row2"><div><label for="p-amt">Tutar</label><input id="p-amt" type="text" inputmode="decimal" maxlength="12" value="${esc(price.amount || '')}"></div>
      <div><label for="p-cur">Para birimi</label><select id="p-cur">${['₺', '€', '$'].map((c) => `<option${c === (price.currency || '₺') ? ' selected' : ''}>${c}</option>`).join('')}</select></div></div>
      <label for="p-date">Fiyatın tarihi</label><input id="p-date" type="month" value="${esc((price.date || new Date().toISOString().slice(0, 7)).slice(0, 7))}">`}
      <p class="foot" id="t-msg" role="status"></p>
      <button class="btn big" type="button" id="t-prev">Önizle</button>
      <div id="t-preview" class="phone" hidden></div>
      <button class="btn big" type="submit">Kaydet</button>
      ${row ? `<button class="btn secondary big" type="button" id="t-del">${row.ozel ? 'Bu öğeyi sil' : 'Varsayılana dön'}</button>` : ''}
    </form>`;
  const $ = (q) => el.querySelector(q);
  const msg = (m) => { $('#t-msg').textContent = m; };
  let coords = cur.coords || null;
  const val = (key) => cleanLoc(Object.fromEntries(LANGS.map(([l]) => [l, $(`#${key}-${l}`)?.value])));
  const collect = () => {
    const f = { name: val('name'), category: $('#t-cat').value, ozet: val('ozet') };
    if (tur === 'yer') {
      f.summary = val('summary'); f.best_time = val('best_time');
      const entry = { fee: $('#t-fee').value, note: val('entry') };
      const same = canon(entry) === canon({ fee: cur.entry?.fee, note: cur.entry?.note || {} });
      f.entry = same && cur.entry ? cur.entry : { ...(cur.entry || {}), ...entry, written: new Date().toISOString().slice(0, 10), verified: false };
      f.coords = coords; if (coords && canon(coords) !== canon(cur.coords)) f.coords_approx = true;
    } else {
      f.description = val('description');
      f.vegetarian = !!$('[data-tag="vegetarian"]').checked;
      f.tags = [...el.querySelectorAll('[data-tag]')].filter((c) => c.checked && c.dataset.tag !== 'vegetarian').map((c) => c.dataset.tag);
      f.allergens = [...el.querySelectorAll('[data-al]')].filter((c) => c.checked).map((c) => c.dataset.al);
      const amt = $('#p-amt').value.trim().replace(',', '.');
      if (amt) f.price = { amount: amt, currency: $('#p-cur').value, date: $('#p-date').value };
    }
    // Empty values that the bundled item does not have are left out, so "no change" really is no change.
    for (const [k, v] of Object.entries(f)) if ((v == null || (typeof v === 'object' && !Object.keys(v).length) || v === false) && base?.[k] === undefined) delete f[k];
    return f;
  };
  const problem = (f) => {
    const both = (o) => !!(o && o.tr && o.en);
    if (!both(f.name)) return 'Ad: Türkçe ve İngilizce zorunlu.';
    if (!both(tur === 'yer' ? f.summary : f.description)) return 'Açıklama: Türkçe ve İngilizce zorunlu.';
    if (tur === 'yer' && !both(f.ozet)) return 'Kısa özet: Türkçe ve İngilizce zorunlu.';
    if (f.price && !/^\d+([.]\d{1,2})?$/.test(f.price.amount)) return 'Fiyat yalnızca sayı olmalı (örn. 120 veya 12.50).';
    return '';
  };
  $('#t-prev').addEventListener('click', () => {
    const f = collect(); const pv = $('#t-preview'); pv.hidden = false;
    const item = { ...(base || {}), ...cur, ...f, id: isNew ? 'x-onizleme' : id };
    if (item.price === null) delete item.price;
    let plang = getLang();
    const draw = () => {
      pv.innerHTML = `<div class="pv-lang">${['tr', 'en'].map((l) => `<button type="button" class="chip" data-pl="${l}" aria-pressed="${l === plang}">${l.toUpperCase()}</button>`).join('')} <span class="foot">Uygulamadaki görünüm (360 px)</span></div>
        ${tur === 'yer' ? `${placeCard(item, plang, t, { level: 3 })}<div class="card"><p>${esc(loc(item.summary, plang))}</p><p class="foot">${esc(loc(item.best_time, plang))}</p><p class="foot">${esc(loc(item.entry?.note, plang))}</p></div>` : foodCardHtml(item, plang, t)}`;
      pv.querySelectorAll('[data-pl]').forEach((b) => b.addEventListener('click', () => { plang = b.dataset.pl; draw(); }));
    };
    draw(); pv.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });
  if (tur === 'yer') {
    const show = () => { $('#t-co').textContent = coords ? `Enlem ${Number(coords[0]).toFixed(5)}, boylam ${Number(coords[1]).toFixed(5)}` : 'Konum seçilmedi'; };
    show();
    const cities = await loadCities();
    loadLeaflet().then((L) => {
      if (stale() || !$('#t-pick')) return;
      const c0 = cities.cities.find((c) => c.id === city).center;
      const map = L.map('t-pick').setView(coords || c0, coords ? 15 : 12);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap contributors' }).addTo(map);
      let marker = coords ? L.marker(coords).addTo(map) : null;
      map.on('click', (ev) => { coords = [ev.latlng.lat, ev.latlng.lng]; if (marker) marker.setLatLng(ev.latlng); else marker = L.marker(ev.latlng).addTo(map); show(); });
    }).catch(() => { $('#t-pick').textContent = 'Harita yüklenemedi (internet?).'; });
  }
  $('#tf').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const f = collect(); const pr = problem(f);
    if (pr) return msg(pr);
    msg('Kaydediliyor…');
    let r;
    if (isNew) {
      const rid = newId(f.name.en, [...baseList.map((x) => x.id), ...o.items.map((x) => x.id)]);
      r = await rest('icerik_ogeleri', { method: 'POST', body: { tur, sehir: city, oge_id: rid, ozel: true, veri: f }, prefer: 'return=minimal' });
    } else if (row?.ozel) {
      r = await rest(`icerik_ogeleri?id=eq.${row.id}`, { method: 'PATCH', body: { veri: f }, prefer: 'return=minimal' });
    } else {
      const veri = diffFields(base, f); // only what differs from the bundled text replaces it
      if (!Object.keys(veri).length) r = row ? await rest(`icerik_ogeleri?id=eq.${row.id}`, { method: 'DELETE', prefer: 'return=minimal' }) : [];
      else r = await rest('icerik_ogeleri?on_conflict=tur,sehir,oge_id', { method: 'POST', body: { tur, sehir: city, oge_id: id, ozel: false, veri }, prefer: 'resolution=merge-duplicates,return=minimal' });
    }
    if (r === null) return msg('Kaydedilemedi (alanları kontrol edin).');
    location.hash = back;
  });
  $('#t-del')?.addEventListener('click', async () => {
    if (!confirm(row.ozel ? 'Bu öğe silinsin mi? Geri alınamaz.' : 'Değişiklikler silinip varsayılan metne dönülsün mü?')) return;
    const r = await rest(`icerik_ogeleri?id=eq.${row.id}`, { method: 'DELETE', prefer: 'return=minimal' });
    if (r === null) return msg('Silinemedi.');
    location.hash = back;
  });
}
void photo;
