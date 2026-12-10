// Admin: city management (Turkish UI on purpose). Publish/hide each city and change the order the app lists them in.
// Settings live in Supabase (table sehir_ayarlari, admins only by RLS). Hiding never deletes content: it comes back when the city is published again.
import { esc } from '../util.js';
import { loadAllCities, loadCityFile } from '../data.js';
import { rest } from '../lib/supa.js';
import { moveCity, withPublished, saveCitySettings, refreshCitySettings } from '../lib/cities.js';

/** Confirmation text shown before a city is hidden. `n` = {yer, yemek, isletme, etkinlik} (null = could not be counted). */
export function hideSummary(name, n) {
  const c = (v) => (v === null || v === undefined ? '?' : v);
  const parts = [`${c(n.yer)} yer`, `${c(n.yemek)} yemek`, `${c(n.isletme)} işletme`];
  if (n.etkinlik) parts.push(`${n.etkinlik} etkinlik`);
  return `Bu şehre ait ${parts.join(', ')} gizlenecek.\n\n"${name}" uygulamada, haritada, aramada, önerilerde ve panel formlarında görünmeyecek. İçerikler SİLİNMEZ; şehri tekrar yayına alınca geri gelir.\n\nDevam edilsin mi?`;
}

async function counts(id, biz, ev) {
  const [places, food] = await Promise.all([loadCityFile(id, 'places').catch(() => null), loadCityFile(id, 'food').catch(() => null)]);
  return { yer: places ? places.length : null, yemek: food ? food.length : null, isletme: biz ? biz.filter((b) => b.sehir === id).length : null, etkinlik: ev ? ev.filter((e) => e.sehir === id).length : 0 };
}

export async function view(el, { stale }, nav) {
  await refreshCitySettings(); // start from what the database says (silently keeps the last copy when offline)
  const [biz, ev] = await Promise.all([rest('isletmeler?select=id,sehir'), rest('etkinlikler?select=id,sehir')]);
  if (stale()) return;
  let list = await loadAllCities();
  if (stale()) return;
  const draw = (msg = '') => {
    const live = list.filter((c) => c.published).length;
    el.innerHTML = `<h1>Yönetim</h1>${nav}<h2>Şehir yönetimi</h2>
      <p class="foot">Uygulamadaki şehirler (${list.length}). Sıra, uygulamadaki şehir seçiminin sırasıdır. Gizli şehir hiçbir yerde görünmez; içerikleri silinmez.</p>
      ${biz === null ? '<p class="note">Veritabanına ulaşılamadı: değişiklik kaydedilemeyebilir (supabase/guncelleme-005.sql çalıştırıldı mı?).</p>' : ''}
      <div id="clist">${list.map((c, i) => `<article class="card adm" data-id="${esc(c.id)}">
        <h3 class="ct">${esc(c.name.tr)} <small>(${esc(c.id)})</small></h3>
        <div class="row-actions">
          <button type="button" class="chip" data-a="pub" aria-pressed="${c.published}"${c.published && live === 1 ? ' disabled title="Son yayındaki şehir gizlenemez"' : ''}>${c.published ? 'Yayında' : 'Gizli'}</button>
          <button type="button" class="chip" data-a="up" aria-label="${esc(c.name.tr)}: yukarı taşı"${i === 0 ? ' disabled' : ''}>▲</button>
          <button type="button" class="chip" data-a="down" aria-label="${esc(c.name.tr)}: aşağı taşı"${i === list.length - 1 ? ' disabled' : ''}>▼</button>
        </div></article>`).join('')}</div>
      <p class="foot" id="cmsg" role="status">${esc(msg)}</p>`;
    el.querySelectorAll('#clist [data-a]').forEach((b) => b.addEventListener('click', () => act(b.closest('.adm').dataset.id, b.dataset.a)));
  };
  const act = async (id, a) => {
    const c = list.find((x) => x.id === id);
    let rows;
    if (a === 'pub') {
      if (c.published) {
        if (list.filter((x) => x.published).length <= 1) return draw('Son yayındaki şehir gizlenemez.');
        if (!confirm(hideSummary(c.name.tr, await counts(id, biz, ev)))) return;
      }
      rows = withPublished(list, id, !c.published);
    } else {
      rows = moveCity(list, id, a === 'up' ? -1 : 1);
      if (!rows) return;
    }
    const ok = await saveCitySettings(rows);
    if (!ok) return draw('Kaydedilemedi (internet veya yönetici yetkisi?). supabase/guncelleme-005.sql çalıştırıldı mı?');
    list = await loadAllCities();
    draw(a === 'pub' ? `${c.name.tr}: ${c.published ? 'gizlendi' : 'yayına alındı'}.` : 'Sıra kaydedildi.');
  };
  draw();
}
