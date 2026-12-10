// Admin: health facilities (Turkish UI on purpose). Table saglik_kuruluslari; the database enforces admin-only writes.
import { esc } from '../util.js';
import { loadCities } from '../data.js';
import { loadLeaflet } from '../lib/leaflet.js';
import { rest } from '../lib/supa.js';

const TYPES = [['devlet', 'Devlet hastanesi'], ['ozel', 'Özel hastane / klinik'], ['dis', 'Diş'], ['eczane', 'Eczane']];
const tname = (v) => (TYPES.find((x) => x[0] === v) || [])[1] || v;

export async function list(el, { stale }, nav) {
  const [all, cities] = await Promise.all([rest('saglik_kuruluslari?select=*&order=sehir.asc,sira.asc,ad.asc'), loadCities()]);
  if (stale()) return;
  if (all === null) { el.innerHTML = `<h1>Yönetim</h1>${nav}<p class="note">Sağlık kuruluşları alınamadı (supabase/guncelleme-006.sql çalıştırıldı mı?).</p>`; return; }
  const rows = all.filter((r) => cities.cities.some((c) => c.id === r.sehir));
  const cname = Object.fromEntries(cities.cities.map((c) => [c.id, c.name.tr]));
  el.innerHTML = `<h1>Yönetim</h1>${nav}<p><a class="btn" href="#/admin/healthedit/new">+ Sağlık kuruluşu ekle</a></p>
    <p class="foot">${rows.length} kuruluş. Yalnızca “Aktif” olanlar uygulamada, şehrin Sağlık ekranında görünür.</p>
    ${rows.map((r) => `<article class="card adm" data-id="${esc(r.id)}"><h2 class="ct">${esc(r.ad)}</h2>
      <p class="foot">${esc(cname[r.sehir] || r.sehir)} · ${esc(tname(r.tur))}${r.yedi_yirmidort ? ' · 7/24' : ''}${r.telefon ? ' · ' + esc(r.telefon) : ''}</p>
      <div class="row-actions"><button type="button" class="chip" data-t="aktif" aria-pressed="${r.aktif}">${r.aktif ? 'Aktif' : 'Pasif'}</button><a class="chip" href="#/admin/healthedit/${esc(r.id)}">Düzenle</a></div></article>`).join('')}`;
  el.querySelectorAll('[data-t]').forEach((b) => b.addEventListener('click', async () => {
    const row = rows.find((x) => x.id === b.closest('.adm').dataset.id);
    const r = await rest(`saglik_kuruluslari?id=eq.${row.id}`, { method: 'PATCH', body: { aktif: !row.aktif }, prefer: 'return=minimal' });
    if (r === null) { alert('Kaydedilemedi.'); return; }
    row.aktif = !row.aktif; b.setAttribute('aria-pressed', row.aktif); b.textContent = row.aktif ? 'Aktif' : 'Pasif';
  }));
}

export async function edit(el, id, { stale }, nav) {
  const cities = await loadCities();
  const hc = cities.cities.filter((c) => c.health);
  const cl = hc.length ? hc : cities.cities;
  let r = { ad: '', sehir: cl[0].id, tur: 'ozel', adres: '', telefon: '', whatsapp: '', diller: '', yedi_yirmidort: false, lat: null, lng: null, aktif: true, sira: 100 };
  if (id && id !== 'new') {
    const got = await rest(`saglik_kuruluslari?select=*&id=eq.${encodeURIComponent(id)}`);
    if (stale()) return;
    if (!got || !got[0]) { el.innerHTML = `<h1>Yönetim</h1>${nav}<p class="note">Kuruluş bulunamadı.</p>`; return; }
    r = { ...r, ...got[0] };
    for (const k of ['adres', 'telefon', 'whatsapp', 'diller']) r[k] = r[k] || '';
  }
  const isNew = !r.id;
  const $ = (s) => el.querySelector(s);
  el.innerHTML = `<h1>Yönetim</h1>${nav}<h2>${isNew ? 'Yeni sağlık kuruluşu' : 'Sağlık kuruluşunu düzenle'}</h2>
    <form id="hf" class="form" novalidate>
      <label for="h-ad">Ad *</label><input id="h-ad" maxlength="160" value="${esc(r.ad)}">
      <label for="h-sehir">Şehir *</label><select id="h-sehir">${cl.map((c) => `<option value="${c.id}"${c.id === r.sehir ? ' selected' : ''}>${esc(c.name.tr)}</option>`).join('')}</select>
      <label for="h-tur">Tür *</label><select id="h-tur">${TYPES.map(([v, n]) => `<option value="${v}"${v === r.tur ? ' selected' : ''}>${n}</option>`).join('')}</select>
      <label for="h-adres">Adres</label><textarea id="h-adres" rows="2" maxlength="300">${esc(r.adres)}</textarea>
      <label for="h-tel">Telefon (örn. +90 …)</label><input id="h-tel" type="tel" inputmode="tel" maxlength="30" value="${esc(r.telefon)}">
      <label for="h-wa">WhatsApp (ülke koduyla, örn. 90…)</label><input id="h-wa" type="tel" inputmode="tel" maxlength="30" value="${esc(r.whatsapp)}">
      <label for="h-dil">Konuşulan diller (örn. Türkçe, English, Deutsch)</label><input id="h-dil" maxlength="160" value="${esc(r.diller)}">
      <label class="check"><input type="checkbox" id="h-247"${r.yedi_yirmidort ? ' checked' : ''}> 7/24 açık</label>
      <label for="h-sira">Sıra (küçük olan önce)</label><input id="h-sira" type="number" min="0" max="100000" value="${esc(r.sira)}">
      <h3>Konum</h3><p class="foot">Haritaya dokunarak işaretleyin.</p><div id="h-pick" class="hmap"></div><p class="foot" id="h-coords"></p>
      <label class="check"><input type="checkbox" id="h-aktif"${r.aktif ? ' checked' : ''}> Aktif (uygulamada görünsün)</label>
      <p class="foot" id="h-msg" role="status"></p>
      <button class="btn" type="submit">Kaydet</button>${isNew ? '' : ' <button class="btn secondary" type="button" id="h-del">Sil</button>'}
    </form>`;
  let marker = null;
  const showC = () => { $('#h-coords').textContent = r.lat != null ? `Enlem ${Number(r.lat).toFixed(5)}, boylam ${Number(r.lng).toFixed(5)}` : 'Konum seçilmedi'; };
  loadLeaflet().then((L) => {
    if (stale() || !$('#h-pick')) return;
    const c0 = cities.cities.find((c) => c.id === r.sehir).center;
    const map = L.map('h-pick').setView(r.lat != null ? [r.lat, r.lng] : c0, r.lat != null ? 15 : 12);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap contributors' }).addTo(map);
    const put = (ll) => { r.lat = ll.lat; r.lng = ll.lng; if (marker) marker.setLatLng(ll); else marker = L.marker(ll).addTo(map); showC(); };
    if (r.lat != null) put({ lat: r.lat, lng: r.lng });
    map.on('click', (ev) => put(ev.latlng));
  }).catch(() => { $('#h-pick').textContent = 'Harita yüklenemedi (internet?).'; });
  showC();
  $('#hf').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const msg = (m) => { $('#h-msg').textContent = m; };
    const ad = $('#h-ad').value.trim();
    if (ad.length < 2) return msg('Ad gerekli.');
    const tel = $('#h-tel').value.trim(); const wa = $('#h-wa').value.trim();
    for (const [v, n] of [[tel, 'Telefon'], [wa, 'WhatsApp']]) if (v && !/^\+?[\d\s()-]{6,}$/.test(v)) return msg(`${n} yalnızca rakam, boşluk ve + içermeli.`);
    const body = { ad, sehir: $('#h-sehir').value, tur: $('#h-tur').value, adres: $('#h-adres').value.trim() || null, telefon: tel || null, whatsapp: wa || null,
      diller: $('#h-dil').value.trim() || null, yedi_yirmidort: $('#h-247').checked, lat: r.lat, lng: r.lng, aktif: $('#h-aktif').checked, sira: Number($('#h-sira').value) || 100 };
    msg('Kaydediliyor…');
    const res = isNew ? await rest('saglik_kuruluslari', { method: 'POST', body, prefer: 'return=minimal' }) : await rest(`saglik_kuruluslari?id=eq.${r.id}`, { method: 'PATCH', body, prefer: 'return=minimal' });
    if (res === null) return msg('Kaydedilemedi (alanları kontrol edin).');
    location.hash = '#/admin/health';
  });
  $('#h-del')?.addEventListener('click', async () => {
    if (!confirm('Bu kuruluş silinsin mi? Geri alınamaz.')) return;
    const res = await rest(`saglik_kuruluslari?id=eq.${r.id}`, { method: 'DELETE', prefer: 'return=minimal' });
    if (res === null) { $('#h-msg').textContent = 'Silinemedi.'; return; }
    location.hash = '#/admin/health';
  });
}
