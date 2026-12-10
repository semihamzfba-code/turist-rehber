// Admin: events (Turkish UI on purpose). Only reachable for e-mails in `adminler`; the database enforces it too.
import { esc } from '../util.js';
import { loadCities } from '../data.js';
import { loadLeaflet } from '../lib/leaflet.js';
import { rest, uploadPhoto } from '../lib/supa.js';
import { toWebp } from './admin.js';

const CATS = [['konser', 'Konser'], ['festival', 'Festival'], ['spor', 'Spor'], ['sergi', 'Sergi'], ['pazar', 'Yerel pazar']];
const LANGS = [['tr', 'Türkçe'], ['en', 'English'], ['de', 'Deutsch'], ['ru', 'Русский'], ['pl', 'Polski'], ['uk', 'Українська'], ['ar', 'العربية'], ['nl', 'Nederlands']];

export async function list(el, { stale }, nav) {
  const [all, cities] = await Promise.all([rest('etkinlikler?select=id,ad,sehir,baslangic,bitis,kategori,aktif,ornek&order=baslangic.desc'), loadCities()]);
  if (stale()) return;
  const rows = all === null ? null : all.filter((e) => cities.cities.some((c) => c.id === e.sehir)); // events of cities that are not listed are not shown
  if (rows === null) { el.innerHTML = `<h1>Yönetim</h1>${nav}<p class="note">Etkinlikler alınamadı (supabase/guncelleme-003.sql çalıştırıldı mı?).</p>`; return; }
  const today = new Date().toISOString().slice(0, 10);
  const cname = Object.fromEntries(cities.cities.map((c) => [c.id, c.name.tr]));
  el.innerHTML = `<h1>Yönetim</h1>${nav}<p><a class="btn" href="#/admin/event/new">+ Etkinlik ekle</a></p>
    <p class="foot">${rows.length} etkinlik. Geçmiş etkinlikler uygulamada otomatik gizlenir.</p>
    ${rows.map((e) => `<article class="card adm" data-id="${e.id}"><h2 class="ct">${esc(e.ad)}</h2>
      <p class="foot">${esc(cname[e.sehir] || e.sehir)} · ${esc(e.baslangic)}${e.bitis !== e.baslangic ? ' – ' + esc(e.bitis) : ''} · ${esc((CATS.find((c) => c[0] === e.kategori) || [])[1] || e.kategori)}${e.ornek ? ' · ÖRNEK' : ''}${e.bitis < today ? ' · geçmiş' : ''}</p>
      <div class="row-actions"><button type="button" class="chip" data-t="aktif" aria-pressed="${e.aktif}">${e.aktif ? 'Aktif' : 'Pasif'}</button><a class="chip" href="#/admin/event/${e.id}">Düzenle</a></div></article>`).join('') || '<p class="empty">Henüz etkinlik yok.</p>'}`;
  el.querySelectorAll('[data-t]').forEach((b) => b.addEventListener('click', async () => {
    const row = rows.find((x) => x.id === b.closest('.adm').dataset.id);
    const r = await rest(`etkinlikler?id=eq.${row.id}`, { method: 'PATCH', body: { aktif: !row.aktif }, prefer: 'return=minimal' });
    if (r === null) { alert('Kaydedilemedi.'); return; }
    row.aktif = !row.aktif; b.setAttribute('aria-pressed', row.aktif); b.textContent = row.aktif ? 'Aktif' : 'Pasif';
  }));
}

export async function edit(el, id, { stale }, nav) {
  const cities = await loadCities();
  let e = { ad: '', sehir: cities.default, mekan: '', lat: null, lng: null, baslangic: '', bitis: '', saat: '', kategori: 'konser', aciklama: {}, fotograf: null, resmi_link: '', bilet_link: '', aktif: true, ornek: false };
  if (id && id !== 'new') {
    const r = await rest(`etkinlikler?select=*&id=eq.${encodeURIComponent(id)}`);
    if (stale()) return;
    if (!r || !r[0]) { el.innerHTML = `<h1>Yönetim</h1>${nav}<p class="note">Etkinlik bulunamadı.</p>`; return; }
    e = { ...e, ...r[0], sehir: cities.cities.some((c) => c.id === r[0].sehir) ? r[0].sehir : cities.default, saat: r[0].saat || '', mekan: r[0].mekan || '', resmi_link: r[0].resmi_link || '', bilet_link: r[0].bilet_link || '' };
  }
  const isNew = !e.id;
  const $ = (s) => el.querySelector(s);
  el.innerHTML = `<h1>Yönetim</h1>${nav}<h2>${isNew ? 'Yeni etkinlik' : 'Etkinliği düzenle'}${e.ornek ? ' (örnek kayıt)' : ''}</h2>
    <form id="ef" class="form" novalidate>
      <label for="e-ad">Etkinlik adı *</label><input id="e-ad" maxlength="140" value="${esc(e.ad)}">
      <label for="e-sehir">Şehir *</label><select id="e-sehir">${cities.cities.map((c) => `<option value="${c.id}"${c.id === e.sehir ? ' selected' : ''}>${esc(c.name.tr)}</option>`).join('')}</select>
      <label for="e-kat">Kategori *</label><select id="e-kat">${CATS.map(([v, n]) => `<option value="${v}"${v === e.kategori ? ' selected' : ''}>${n}</option>`).join('')}</select>
      <div class="row2"><div><label for="e-bas">Başlangıç *</label><input id="e-bas" type="date" value="${esc(e.baslangic)}"></div><div><label for="e-bit">Bitiş *</label><input id="e-bit" type="date" value="${esc(e.bitis)}"></div></div>
      <label for="e-saat">Saat (isteğe bağlı, örn. 20:30)</label><input id="e-saat" type="time" value="${esc(e.saat)}">
      <label for="e-mekan">Mekan</label><input id="e-mekan" maxlength="160" value="${esc(e.mekan)}">
      <label for="e-res">Resmî bilgi bağlantısı (https://…)</label><input id="e-res" type="url" inputmode="url" value="${esc(e.resmi_link)}">
      <label for="e-bilet">Bilet bağlantısı (https://…)</label><input id="e-bilet" type="url" inputmode="url" value="${esc(e.bilet_link)}">
      <h3>Açıklama</h3>
      ${LANGS.map(([l, n], i) => `${i === 4 ? '<details><summary>Diğer diller (boşsa İngilizce gösterilir)</summary>' : ''}<label for="e-d-${l}">${n}</label><textarea id="e-d-${l}" rows="3" maxlength="600">${esc(e.aciklama?.[l] || '')}</textarea>`).join('')}</details>
      <h3>Fotoğraf</h3><div id="e-photo"></div><input id="e-file" type="file" accept="image/*">
      <h3>Konum (isteğe bağlı)</h3><p class="foot">Haritaya dokunarak işaretleyin.</p><div id="e-pick" class="hmap"></div><p class="foot" id="e-coords"></p>
      <label class="check"><input type="checkbox" id="e-aktif"${e.aktif ? ' checked' : ''}> Aktif (uygulamada görünsün)</label>
      <p class="foot" id="e-msg" role="status"></p>
      <button class="btn" type="submit">Kaydet</button>${isNew ? '' : ' <button class="btn secondary" type="button" id="e-del">Sil</button>'}
    </form>`;
  const drawPhoto = () => { $('#e-photo').innerHTML = e.fotograf ? `<img src="${esc(e.fotograf)}" alt="" style="max-width:100%;max-height:160px;border-radius:10px"> <button type="button" class="chip" id="e-rm">Kaldır</button>` : '<p class="foot">Fotoğraf yok.</p>'; $('#e-rm')?.addEventListener('click', () => { e.fotograf = null; drawPhoto(); }); };
  drawPhoto();
  $('#e-file').addEventListener('change', async (ev) => {
    const f = ev.target.files[0]; if (!f) return;
    $('#e-msg').textContent = 'Fotoğraf yükleniyor…';
    const blob = await toWebp(f); const url = blob && await uploadPhoto(blob, `etkinlik-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.webp`);
    $('#e-msg').textContent = url ? '' : 'Fotoğraf yüklenemedi.'; if (url) { e.fotograf = url; drawPhoto(); }
    ev.target.value = '';
  });
  let marker = null;
  const showC = () => { $('#e-coords').textContent = e.lat != null ? `Enlem ${Number(e.lat).toFixed(5)}, boylam ${Number(e.lng).toFixed(5)}` : 'Konum seçilmedi'; };
  loadLeaflet().then((L) => {
    if (stale() || !$('#e-pick')) return;
    const c0 = cities.cities.find((c) => c.id === e.sehir).center;
    const map = L.map('e-pick').setView(e.lat != null ? [e.lat, e.lng] : c0, e.lat != null ? 15 : 12);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap contributors' }).addTo(map);
    const put = (ll) => { e.lat = ll.lat; e.lng = ll.lng; if (marker) marker.setLatLng(ll); else marker = L.marker(ll).addTo(map); showC(); };
    if (e.lat != null) put({ lat: e.lat, lng: e.lng });
    map.on('click', (ev) => put(ev.latlng));
  }).catch(() => { $('#e-pick').textContent = 'Harita yüklenemedi (internet?).'; });
  showC();
  $('#ef').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const msg = (m) => { $('#e-msg').textContent = m; };
    const ad = $('#e-ad').value.trim(); const bas = $('#e-bas').value; const bit = $('#e-bit').value || bas;
    if (ad.length < 2) return msg('Etkinlik adı gerekli.');
    if (!bas) return msg('Başlangıç tarihi gerekli.');
    if (bit < bas) return msg('Bitiş tarihi başlangıçtan önce olamaz.');
    const link = (v) => v.trim() || null;
    for (const [id2, n] of [['#e-res', 'Resmî bağlantı'], ['#e-bilet', 'Bilet bağlantısı']]) { const v = $(id2).value.trim(); if (v && !/^https:\/\//i.test(v)) return msg(`${n} https:// ile başlamalı.`); }
    const aciklama = Object.fromEntries(LANGS.map(([l]) => [l, $(`#e-d-${l}`).value.trim()]).filter(([, v]) => v));
    const body = { ad, sehir: $('#e-sehir').value, kategori: $('#e-kat').value, baslangic: bas, bitis: bit, saat: $('#e-saat').value || null, mekan: $('#e-mekan').value.trim() || null,
      lat: e.lat, lng: e.lng, resmi_link: link($('#e-res').value), bilet_link: link($('#e-bilet').value), aciklama, fotograf: e.fotograf, aktif: $('#e-aktif').checked };
    msg('Kaydediliyor…');
    const r = isNew ? await rest('etkinlikler', { method: 'POST', body, prefer: 'return=minimal' }) : await rest(`etkinlikler?id=eq.${e.id}`, { method: 'PATCH', body, prefer: 'return=minimal' });
    if (r === null) return msg('Kaydedilemedi (alanları kontrol edin).');
    location.hash = '#/admin/events';
  });
  $('#e-del')?.addEventListener('click', async () => {
    if (!confirm('Bu etkinlik silinsin mi? Geri alınamaz.')) return;
    const r = await rest(`etkinlikler?id=eq.${e.id}`, { method: 'DELETE', prefer: 'return=minimal' });
    if (r === null) { $('#e-msg').textContent = 'Silinemedi.'; return; }
    location.hash = '#/admin/events';
  });
}
