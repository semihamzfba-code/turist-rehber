// Admin panel (/#/admin). Turkish only on purpose: it is used by the site owner. Visible only to e-mails in the `adminler` table.
import { esc } from '../util.js';
import { icon } from '../lib/icons.js';
import { loadCities, loadAllPlaces } from '../data.js';
import { loadLeaflet } from '../lib/leaflet.js';
import { rest, rpc, isSignedIn, userEmail, uploadPhoto, deletePhoto } from '../lib/supa.js';
import { bizCard } from './biz.js';
import { levelText } from '../lib/biz.js';

const LANGS = ['tr', 'en', 'de', 'ru'];
const LNAME = { tr: 'Türkçe (zorunlu)', en: 'English', de: 'Deutsch', ru: 'Русский' };
const tt = (k) => k;

export async function render(el, route, ctx) {
  const { stale } = ctx;
  if (!isSignedIn()) { el.innerHTML = `<h1>Yönetim</h1><p>Önce giriş yapın.</p><a class="btn" href="#/account">Giriş</a>`; return; }
  const ok = await rpc('ben_admin');
  if (stale()) return;
  if (ok !== true) {
    el.innerHTML = `<h1>Yönetim</h1><p class="note">${esc(userEmail())} yönetici listesinde değil (veya veritabanı kurulumu henüz yapılmadı). Kurulum için supabase/README.md dosyasına bakın.</p><a class="btn secondary" href="#/account">Üyelik</a>`;
    return;
  }
  const [sub, id] = route.params;
  if (sub === 'edit') return edit(el, id, ctx);
  if (sub === 'stats') return stats(el, ctx);
  if (sub === 'reviews') return reviews(el, ctx);
  if (sub === 'content') return (await import('./admin-content.js')).hub(el, ctx, nav('content'));
  if (sub === 'photos') return (await import('./admin-content.js')).photos(el, route.params.slice(1), ctx, nav('content'));
  if (sub === 'texts') return (await import('./admin-content.js')).texts(el, route.params.slice(1), ctx, nav('content'));
  if (sub === 'cities') return (await import('./admin-cities.js')).view(el, ctx, nav('cities'));
  if (sub === 'health') return (await import('./admin-health.js')).list(el, ctx, nav('health'));
  if (sub === 'healthedit') return (await import('./admin-health.js')).edit(el, id, ctx, nav('health'));
  if (sub === 'events') return (await import('./admin-events.js')).list(el, ctx, nav('events'));
  if (sub === 'event') return (await import('./admin-events.js')).edit(el, id, ctx, nav('events'));
  return list(el, ctx);
}

const nav = (active) => `<div class="chips admin-nav"><a class="chip" href="#/admin" aria-pressed="${active === 'list'}">İşletmeler</a><a class="chip" href="#/admin/stats" aria-pressed="${active === 'stats'}">İstatistik</a><a class="chip" href="#/admin/reviews" aria-pressed="${active === 'reviews'}">Puanlar</a><a class="chip" href="#/admin/events" aria-pressed="${active === 'events'}">Etkinlikler</a><a class="chip" href="#/admin/content" aria-pressed="${active === 'content'}">İçerik ve fotoğraf</a><a class="chip" href="#/admin/cities" aria-pressed="${active === 'cities'}">Şehirler</a><a class="chip" href="#/admin/health" aria-pressed="${active === 'health'}">Sağlık</a><a class="chip" href="#/admin/edit/new">+ Yeni ekle</a></div>`;

async function list(el, { stale }) {
  const [all, cities] = await Promise.all([rest('isletmeler?select=*&order=tur.asc,sehir.asc,sira.asc,ad.asc'), loadCities()]);
  if (stale()) return;
  if (all === null) { el.innerHTML = `<h1>Yönetim</h1><p class="note">Veritabanına ulaşılamadı veya tablolar yok. supabase/kurulum.sql çalıştırıldı mı?</p>`; return; }
  const known = new Set(cities.cities.map((c) => c.id));
  const rows = all.filter((b) => known.has(b.sehir)); // records of cities that are not listed (removed or hidden) stay in the database but are not shown
  const cname = Object.fromEntries(cities.cities.map((c) => [c.id, c.name.tr]));
  const f = { q: '', tur: '', sehir: '', durum: '' };
  const draw = () => {
    const shown = rows.filter((b) => (!f.q || b.ad.toLowerCase().includes(f.q.toLowerCase())) && (!f.tur || b.tur === f.tur) && (!f.sehir || b.sehir === f.sehir)
      && (!f.durum || (f.durum === 'aktif' ? b.aktif : !b.aktif)));
    el.querySelector('#alist').innerHTML = shown.length ? shown.map((b) => `<article class="card adm" data-id="${b.id}">
      <h2 class="ct">${esc(b.ad)}</h2>
      <p class="foot">${b.tur === 'restoran' ? 'Restoran' : 'Tur'} · ${esc(cname[b.sehir] || b.sehir)}${b.bitis ? ` · bitiş ${esc(b.bitis)}` : ''}</p>
      <div class="row-actions">
        <button type="button" class="chip" data-t="aktif" aria-pressed="${b.aktif}">${b.aktif ? 'Aktif' : 'Pasif'}</button>
        <button type="button" class="chip" data-t="one_cikan" aria-pressed="${b.one_cikan}">${b.one_cikan ? '★ Öne çıkan' : '☆ Öne çıkar'}</button>
        <a class="chip" href="#/admin/edit/${b.id}">Düzenle</a>
      </div></article>`).join('') : '<p class="empty">Sonuç yok.</p>';
    el.querySelectorAll('#alist [data-t]').forEach((btn) => btn.addEventListener('click', async () => {
      const row = rows.find((x) => x.id === btn.closest('.adm').dataset.id); const k = btn.dataset.t;
      const r = await rest(`isletmeler?id=eq.${row.id}`, { method: 'PATCH', body: { [k]: !row[k] }, prefer: 'return=minimal' });
      if (r === null) { alert('Kaydedilemedi.'); return; }
      row[k] = !row[k]; draw();
    }));
  };
  el.innerHTML = `<h1>Yönetim</h1>${nav('list')}
    <div class="form"><label for="a-q">Ara</label><input id="a-q" type="search" placeholder="İşletme adı">
    <div class="row2"><div><label for="a-tur">Tür</label><select id="a-tur"><option value="">Hepsi</option><option value="restoran">Restoran</option><option value="tur">Tur</option></select></div>
    <div><label for="a-sehir">Şehir</label><select id="a-sehir"><option value="">Hepsi</option>${cities.cities.map((c) => `<option value="${c.id}">${esc(c.name.tr)}</option>`).join('')}</select></div></div>
    <label for="a-durum">Durum</label><select id="a-durum"><option value="">Hepsi</option><option value="aktif">Aktif</option><option value="pasif">Pasif</option></select></div>
    <p class="foot">${rows.length} işletme</p><div id="alist"></div>`;
  [['#a-q', 'q', 'input'], ['#a-tur', 'tur', 'change'], ['#a-sehir', 'sehir', 'change'], ['#a-durum', 'durum', 'change']].forEach(([s, k, ev]) => el.querySelector(s).addEventListener(ev, (e) => { f[k] = e.target.value; draw(); }));
  draw();
}

const FIELDS_TXT = ['ad', 'semt', 'kategori', 'mutfak', 'calisma_saatleri', 'one_cikan_yemekler', 'telefon', 'whatsapp', 'instagram', 'web', 'sure', 'kalkis_saatleri', 'toplama_bolgeleri', 'fiyat_para'];

async function edit(el, id, { stale }) {
  const cities = await loadCities();
  let b = { tur: 'restoran', sehir: cities.default, aktif: true, one_cikan: false, sira: 100, fotograflar: [], aciklama: {}, uye_indirimi: {}, dahil: {}, haric: {}, iptal_kosulu: {}, fiyat_para: 'EUR' };
  if (id && id !== 'new') {
    const r = await rest(`isletmeler?select=*&id=eq.${id}`);
    if (stale()) return;
    if (!r || !r[0]) { el.innerHTML = `<h1>Yönetim</h1><p class="note">Kayıt bulunamadı.</p>${nav('')}`; return; }
    b = r[0];
    if (!cities.cities.some((c) => c.id === b.sehir)) b = { ...b, sehir: cities.default }; // its city is not listed any more: pick a listed one
  }
  const ml = (key, label, rows = 3) => `<fieldset class="choice"><legend>${label}</legend>${LANGS.map((l) => `<label for="f-${key}-${l}">${LNAME[l]}</label><textarea id="f-${key}-${l}" rows="${rows}">${esc((b[key] || {})[l] || '')}</textarea>`).join('')}</fieldset>`;
  const tx = (k, label, type = 'text') => `<label for="f-${k}">${label}</label><input id="f-${k}" type="${type}" value="${esc(b[k] ?? '')}">`;
  el.innerHTML = `<a class="back" href="#/admin">${icon('arrow-left')} Liste</a><h1>${id === 'new' ? 'Yeni işletme' : esc(b.ad)}</h1>
  <form id="af" class="form">
    <label for="f-tur">Tür</label><select id="f-tur"><option value="restoran">Restoran</option><option value="tur">Tur</option></select>
    <label for="f-sehir">Şehir</label><select id="f-sehir">${cities.cities.map((c) => `<option value="${c.id}">${esc(c.name.tr)}</option>`).join('')}</select>
    ${tx('ad', 'Ad *')}${tx('semt', 'Semt')}${tx('kategori', 'Kategori')}
    <div class="only-r">${tx('mutfak', 'Mutfak')}
      <label for="f-fiyat_seviyesi">Fiyat seviyesi</label><select id="f-fiyat_seviyesi"><option value="">–</option>${[1, 2, 3, 4].map((n) => `<option value="${n}">${levelText(n)}</option>`).join('')}</select>
      <label for="f-calisma_saatleri">Çalışma saatleri</label><textarea id="f-calisma_saatleri" rows="3">${esc(b.calisma_saatleri || '')}</textarea>
      <label for="f-one_cikan_yemekler">Öne çıkan yemekler (her satıra bir tane)</label><textarea id="f-one_cikan_yemekler" rows="3">${esc(b.one_cikan_yemekler || '')}</textarea></div>
    <div class="only-t">${tx('sure', 'Süre (ör. 8 saat)')}
      <label for="f-kalkis_saatleri">Kalkış saatleri (satır satır)</label><textarea id="f-kalkis_saatleri" rows="2">${esc(b.kalkis_saatleri || '')}</textarea>
      <label for="f-toplama_bolgeleri">Toplama bölgeleri</label><textarea id="f-toplama_bolgeleri" rows="2">${esc(b.toplama_bolgeleri || '')}</textarea>
      <div class="row2"><div>${tx('fiyat', 'Başlangıç fiyatı', 'number')}</div><div>${tx('fiyat_para', 'Para birimi')}</div></div>${tx('fiyat_tarihi', 'Fiyat tarihi', 'date')}
      ${ml('dahil', 'Dahil olanlar (satır satır)')}${ml('haric', 'Dahil olmayanlar (satır satır)')}${ml('iptal_kosulu', 'İptal koşulu', 2)}</div>
    ${ml('aciklama', 'Açıklama (boş dil İngilizceye düşer)', 4)}${ml('uye_indirimi', 'Üyelere özel indirim metni', 2)}
    <h2>İletişim</h2>${tx('telefon', 'Telefon (örn. +90 5xx xxx xx xx)', 'tel')}${tx('whatsapp', 'WhatsApp (yalnızca rakam, 905xxxxxxxxx)', 'tel')}${tx('instagram', 'Instagram (@kullanici veya link)')}${tx('web', 'Web sitesi')}
    <h2>Fotoğraflar (en fazla 6)</h2><div id="photos" class="photos"></div>
    <label for="f-up">Telefondan fotoğraf ekle</label><input id="f-up" type="file" accept="image/*" multiple>
    <h2>Konum</h2><p class="foot">Haritaya dokunarak işaretleyin.</p><div id="pick" style="height:260px;border-radius:12px;border:1px solid var(--border)"></div>
    <p class="foot" id="coords"></p>
    <div class="row2">${tx('sira', 'Sıralama (küçük önce)', 'number')}${tx('bitis', 'Bitiş tarihi', 'date')}</div>
    <label class="opt"><input type="checkbox" id="f-aktif"><span>Aktif</span></label>
    <label class="opt"><input type="checkbox" id="f-one_cikan"><span>Öne çıkan</span></label>
    <h2>Önizleme</h2><div id="preview" class="plist"></div>
    <button class="btn" type="submit">Kaydet</button>
    ${id !== 'new' ? '<button class="btn danger" type="button" id="del">Sil</button>' : ''}
    <p class="foot" id="msg" role="status"></p>
  </form>`;
  const $ = (s) => el.querySelector(s);
  $('#f-tur').value = b.tur; $('#f-sehir').value = b.sehir; $('#f-fiyat_seviyesi').value = b.fiyat_seviyesi ?? '';
  $('#f-aktif').checked = !!b.aktif; $('#f-one_cikan').checked = !!b.one_cikan;
  const kinds = () => { const tur = $('#f-tur').value; el.querySelector('.only-r').hidden = tur !== 'restoran'; el.querySelector('.only-t').hidden = tur !== 'tur'; };
  $('#f-tur').addEventListener('change', kinds); kinds();

  // photos
  const drawPhotos = () => {
    $('#photos').innerHTML = b.fotograflar.map((u, i) => `<div class="phbox"><img src="${esc(u)}" alt=""><button type="button" class="chip" data-i="${i}" aria-label="Fotoğrafı kaldır">✕</button></div>`).join('');
    $('#photos').querySelectorAll('button').forEach((x) => x.addEventListener('click', async () => { const u = b.fotograflar.splice(Number(x.dataset.i), 1)[0]; deletePhoto(u); drawPhotos(); preview(); }));
  };
  drawPhotos();
  $('#f-up').addEventListener('change', async (e) => {
    for (const file of e.target.files) {
      if (b.fotograflar.length >= 6) { $('#msg').textContent = 'En fazla 6 fotoğraf.'; break; }
      $('#msg').textContent = 'Fotoğraf küçültülüp yükleniyor…';
      const blob = await toWebp(file);
      const url = blob && await uploadPhoto(blob, `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.webp`);
      if (url) b.fotograflar.push(url); else $('#msg').textContent = 'Yüklenemedi (kova kurulumu yapıldı mı?).';
    }
    e.target.value = ''; drawPhotos(); preview(); if (b.fotograflar.length) $('#msg').textContent = '';
  });

  // map picker (OpenStreetMap raster tiles; only the owner uses it)
  const center = b.lat != null ? [b.lat, b.lng] : cities.cities.find((c) => c.id === b.sehir).center;
  let marker = null;
  const showCoords = () => { $('#coords').textContent = b.lat != null ? `Enlem ${b.lat.toFixed(5)}, boylam ${b.lng.toFixed(5)}` : 'Konum seçilmedi'; };
  loadLeaflet().then((L) => {
    if (stale() || !$('#pick')) return;
    const map = L.map('pick').setView(center, b.lat != null ? 15 : 12);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap contributors' }).addTo(map);
    const put = (ll) => { b.lat = ll.lat; b.lng = ll.lng; if (marker) marker.setLatLng(ll); else marker = L.marker(ll).addTo(map); showCoords(); };
    if (b.lat != null) put({ lat: b.lat, lng: b.lng });
    map.on('click', (ev) => put(ev.latlng));
    $('#f-sehir').addEventListener('change', () => { if (b.lat == null) map.setView(cities.cities.find((c) => c.id === $('#f-sehir').value).center, 12); });
  }).catch(() => { $('#pick').textContent = 'Harita yüklenemedi (internet?).'; });
  showCoords();

  const collect = () => {
    const v = (k) => ($(`#f-${k}`).value ?? '').trim();
    const o = { ...b, tur: v('tur'), sehir: v('sehir'), fiyat_seviyesi: v('fiyat_seviyesi') ? Number(v('fiyat_seviyesi')) : null,
      fiyat: v('fiyat') ? Number(v('fiyat')) : null, fiyat_tarihi: v('fiyat_tarihi') || null, sira: Number(v('sira')) || 100, bitis: v('bitis') || null,
      aktif: $('#f-aktif').checked, one_cikan: $('#f-one_cikan').checked };
    for (const k of FIELDS_TXT) o[k] = v(k) || null;
    o.whatsapp = o.whatsapp ? o.whatsapp.replace(/\D/g, '') : null;
    for (const k of ['aciklama', 'uye_indirimi', 'dahil', 'haric', 'iptal_kosulu']) o[k] = Object.fromEntries(LANGS.map((l) => [l, ($(`#f-${k}-${l}`).value || '').trim()]).filter(([, x]) => x));
    return o;
  };
  const preview = () => { const o = collect(); $('#preview').innerHTML = bizCard({ ...o, id: 'preview' }, 'tr', (k) => ({ 'biz.badge': 'Anlaşmalı işletme', 'disc.title': 'Üyelere özel indirim' }[k] || k)).replace(/href="[^"]*"/, 'href="#"'); };
  el.querySelector('#af').addEventListener('input', preview); preview();

  $('#af').addEventListener('submit', async (e) => {
    e.preventDefault();
    const o = collect();
    if (!o.ad) { $('#msg').textContent = 'Ad zorunlu.'; return; }
    if (!o.aciklama.tr) { $('#msg').textContent = 'Türkçe açıklama zorunlu.'; return; }
    const body = { ...o }; delete body.id; delete body.created_at; delete body.updated_at;
    const r = id === 'new' ? await rest('isletmeler', { method: 'POST', body, prefer: 'return=representation' }) : await rest(`isletmeler?id=eq.${id}`, { method: 'PATCH', body, prefer: 'return=representation' });
    if (r === null) { $('#msg').textContent = 'Kaydedilemedi (yetki veya bağlantı).'; return; }
    try { localStorage.removeItem('biz.cache.v1'); } catch { /* ignore */ }
    location.hash = '#/admin';
  });
  $('#del')?.addEventListener('click', async () => {
    if (!confirm('Bu işletme kalıcı olarak silinsin mi?')) return;
    const r = await rest(`isletmeler?id=eq.${id}`, { method: 'DELETE', prefer: 'return=minimal' });
    if (r === null) { $('#msg').textContent = 'Silinemedi.'; return; }
    location.hash = '#/admin';
  });
}

async function reviews(el, { stale }) {
  const [raw, places] = await Promise.all([rpc('admin_puanlar'), loadAllPlaces()]);
  if (stale()) return;
  const known = new Set(places.map((p) => p.id));
  const rows = raw === null ? null : raw.filter((r) => known.has(r.yer_id)); // ratings of places the app no longer lists are not shown
  if (rows === null) { el.innerHTML = `<h1>Yönetim</h1>${nav('reviews')}<p class="note">Puanlar alınamadı (supabase/guncelleme-002.sql çalıştırıldı mı?).</p>`; return; }
  const H = [['manzara', 'Manzara'], ['deger', 'Fiyat/değer'], ['temizlik', 'Temizlik'], ['ulasim', 'Ulaşım'], ['sakin', 'Sakinlik']];
  const f = (v) => (v === null ? '–' : Number(v).toFixed(1).replace('.', ','));
  el.innerHTML = `<h1>Yönetim</h1>${nav('reviews')}<h2>Yer puanları (${rows.length} yer)</h2>
    <p class="foot">Ortalamalar ve puan sayıları. Uygulamada bir başlık en az 5 puan olunca görünür. Şüpheli durumda bir yerin puanlarını sıfırlayabilirsiniz (geri alınamaz).</p>
    ${rows.length ? rows.map((r) => `<article class="card adm" data-id="${esc(r.yer_id)}"><p><b>★ ${f(r.genel)}</b> · <a href="#/place/${esc(r.yer_id)}">${esc(r.yer_id)}</a> · ${r.adet} kişi</p>
      <p class="foot">${H.map(([k, n]) => `${n}: ${f(r[k])} (${r[k + '_n']})`).join(' · ')}</p>
      <div class="row-actions"><button type="button" class="chip" data-a="reset">Puanları sıfırla</button></div></article>`).join('') : '<p class="empty">Henüz puan yok.</p>'}`;
  el.querySelectorAll('[data-a="reset"]').forEach((b) => b.addEventListener('click', async () => {
    const card = b.closest('.adm'); const id = card.dataset.id;
    if (!confirm(`"${id}" için TÜM puanlar silinsin mi? Bu işlem geri alınamaz.`)) return;
    const r = await rpc('puanlari_sifirla', { p_yer_id: id });
    if (r === null) { alert('Sıfırlanamadı.'); return; }
    card.remove();
  }));
}

async function stats(el, { stale }) {
  const [raw, gen, biz, cities] = await Promise.all([rpc('istatistik', { gun: 30 }), rpc('genel_ozet'), rest('isletmeler?select=id,sehir'), loadCities()]);
  if (stale()) return;
  const known = new Set(cities.cities.map((c) => c.id));
  const cityOf = new Map((biz || []).map((b) => [b.id, b.sehir]));
  const rows = raw === null ? null : raw.filter((r) => !cityOf.has(r.isletme_id) || known.has(cityOf.get(r.isletme_id))); // only businesses of listed cities
  if (rows === null) { el.innerHTML = `<h1>Yönetim</h1>${nav('stats')}<p class="note">İstatistik alınamadı (kurulum veya bağlantı).</p>`; return; }
  const g = (gen && gen[0]) || {};
  const month = new Date().toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' });
  const report = (r) => `${r.ad} – ${month} özeti (son 30 gün)\nUygulamada görüntülenme: ${r.goruntuleme}\nWhatsApp tıklaması: ${r.whatsapp} (rezervasyon formu: ${r.rezervasyon})\nArama: ${r.arama}\nYol tarifi: ${r.yol_tarifi}\nBilgi al: ${r.bilgi}\n\nNot: sayılar anonimdir ve tıklama sayısını gösterir; gerçek rezervasyon/satış sayısı değildir.`;
  el.innerHTML = `<h1>Yönetim</h1>${nav('stats')}
    <div class="grid two"><div class="card"><h3>Üye sayısı</h3><p class="result">${g.uye_sayisi ?? '–'}</p></div>
    <div class="card"><h3>İndirim kodları</h3><p class="result">${g.indirim_kodu ?? '–'} <small>(kullanılan: ${g.indirim_kullanildi ?? '–'})</small></p></div></div>
    <h2>Son 30 gün</h2>
    ${rows.length ? rows.map((r) => `<article class="card"><h3>${esc(r.ad)} <small>(${r.tur === 'restoran' ? 'restoran' : 'tur'})</small></h3>
      <p>Görüntülenme <b>${r.goruntuleme}</b> · WhatsApp <b>${r.whatsapp}</b> · Arama <b>${r.arama}</b> · Yol tarifi <b>${r.yol_tarifi}</b> · Bilgi <b>${r.bilgi}</b></p>
      <button type="button" class="btn secondary rep" data-id="${r.isletme_id}">${icon('copy')}Aylık rapor özetini kopyala</button></article>`).join('') : '<p class="empty">Henüz işletme yok.</p>'}
    <h2>Kod doğrulama</h2><div class="form"><label for="k-code">İndirim kodu</label><input id="k-code" placeholder="TCR-XXXXXX" autocapitalize="characters"><button type="button" class="btn" id="k-check">Kodu kontrol et ve kullanıldı işaretle</button><p class="foot" id="k-msg" role="status"></p></div>`;
  el.querySelectorAll('.rep').forEach((b) => b.addEventListener('click', async () => {
    const txt = report(rows.find((r) => r.isletme_id === b.dataset.id));
    try { await navigator.clipboard.writeText(txt); b.textContent = 'Kopyalandı ✓'; } catch { prompt('Kopyalayın:', txt); }
  }));
  el.querySelector('#k-check').addEventListener('click', async () => {
    const code = el.querySelector('#k-code').value.trim().toUpperCase();
    const msg = el.querySelector('#k-msg');
    const r = await rest(`uye_indirimleri?select=id,kod,kullanildi_at,isletmeler(ad)&kod=eq.${encodeURIComponent(code)}`);
    if (!r || !r[0]) { msg.textContent = 'Kod bulunamadı.'; return; }
    if (r[0].kullanildi_at) { msg.textContent = `Bu kod ${new Date(r[0].kullanildi_at).toLocaleString('tr-TR')} tarihinde kullanılmış (${r[0].isletmeler?.ad || ''}).`; return; }
    const u = await rest(`uye_indirimleri?id=eq.${r[0].id}`, { method: 'PATCH', body: { kullanildi_at: new Date().toISOString() }, prefer: 'return=minimal' });
    msg.textContent = u === null ? 'İşaretlenemedi.' : `Geçerli ✓ ${r[0].isletmeler?.ad || ''} – kullanıldı olarak işaretlendi.`;
  });
}

/** Resize to at most 1280 px and encode as WebP in the browser (phones send 5–10 MB originals). */
export async function toWebp(file, max = 1280, q = 0.78) {
  try {
    const bmp = await createImageBitmap(file);
    const s = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    return await new Promise((ok) => c.toBlob((b) => ok(b), 'image/webp', q));
  } catch { return null; }
}

void tt;
