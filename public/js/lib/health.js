// Health facilities added by the admin (table saglik_kuruluslari). Fails soft; the last good copy is kept for offline use.
import { rest } from './supa.js';

const CACHE = 'health.cache.v1';
export const TYPES = ['devlet', 'ozel', 'dis', 'eczane'];

function readCache() {
  try { const c = JSON.parse(localStorage.getItem(CACHE)); return Array.isArray(c?.list) ? c.list : null; } catch { return null; }
}

/** Active facilities of a city, ordered; the list is empty when the table does not exist yet. */
export async function loadFacilities(city) {
  const live = await rest(`saglik_kuruluslari?select=*&aktif=eq.true&sehir=eq.${encodeURIComponent(city)}&order=sira.asc,ad.asc`);
  let list;
  if (Array.isArray(live)) {
    list = live;
    try { const all = (readCache() || []).filter((x) => x.sehir !== city).concat(live); localStorage.setItem(CACHE, JSON.stringify({ at: Date.now(), list: all })); } catch { /* ignore */ }
  } else list = (readCache() || []).filter((x) => x.sehir === city);
  return list.filter((x) => TYPES.includes(x.tur));
}

export const digitsOf = (s) => String(s || '').replace(/\D/g, '');
/** tel: link from a number typed by the admin; "+" is kept when present. */
export const telHref = (s) => { const v = String(s || '').trim(); const d = digitsOf(v); return d ? `tel:${v.startsWith('+') ? '+' : ''}${d}` : ''; };
export const waHref = (s) => { const d = digitsOf(s); return d ? `https://wa.me/${d}` : ''; };
export const mapsSearch = (q) => `https://www.openstreetmap.org/search?query=${encodeURIComponent(q)}`;
