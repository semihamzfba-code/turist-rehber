// Partner businesses (restaurants and tours) from Supabase, with a saved copy for offline use. Fails soft.
import { rest, lastStatus } from './supa.js';
import { DEFAULT_LANG } from '../util.js';

const CACHE = 'biz.cache.v1';
let mem = null;

export function readCache() {
  try { const c = JSON.parse(localStorage.getItem(CACHE)); return Array.isArray(c?.list) ? c : null; } catch { return null; }
}

const active = (b, today = new Date().toISOString().slice(0, 10)) => b.aktif !== false && (!b.bitis || b.bitis >= today);

/** { list, cached } – list of active businesses, newest data when online, last saved copy otherwise. */
export async function loadBusinesses() {
  if (mem) return mem;
  // If the tables do not exist yet (SQL not run), remember that for two hours instead of failing on every screen.
  let missingAt = 0;
  try { missingAt = Number(localStorage.getItem('biz.missing')) || 0; } catch { /* ignore */ }
  const live = Date.now() - missingAt < 2 * 3600 * 1000 ? null : await rest('isletmeler?select=*&aktif=eq.true&order=sira.asc,ad.asc');
  if (Array.isArray(live)) {
    try { localStorage.setItem(CACHE, JSON.stringify({ at: Date.now(), list: live })); } catch { /* ignore */ }
    mem = { list: live.filter((b) => active(b)), cached: false };
  } else {
    if (lastStatus === 404 && Date.now() - missingAt >= 2 * 3600 * 1000) { try { localStorage.setItem('biz.missing', String(Date.now())); } catch { /* ignore */ } }
    const c = readCache();
    mem = { list: (c?.list || []).filter((b) => active(b)), cached: !!c };
  }
  return mem;
}

/** Text in `lang`; an empty language falls back to English, then Turkish (the required language). */
export function bt(obj, lang) {
  if (!obj) return '';
  if (typeof obj === 'string') return obj;
  return (obj[lang] || '').trim() || (obj[DEFAULT_LANG] || '').trim() || (obj.tr || '').trim();
}

export const first = (b) => (b.fotograflar && b.fotograflar[0]) || '';
export const lines = (s) => String(s || '').split('\n').map((x) => x.trim()).filter(Boolean);
export const levelText = (n) => (n ? '₺'.repeat(Math.min(4, Math.max(1, n))) : '');

const seen = new Set();
/** Anonymous counter: only the business id and the kind of event are stored. */
export function track(id, olay) {
  const key = id + olay;
  if (olay === 'goruntuleme' && seen.has(key)) return;
  seen.add(key);
  rest('tiklamalar', { method: 'POST', body: { isletme_id: id, olay } }).catch(() => {});
}

export const digits = (s) => String(s || '').replace(/\D/g, '');
export const waUrl = (number, text) => `https://wa.me/${digits(number)}?text=${encodeURIComponent(text)}`;
export const telUrl = (n) => `tel:+${digits(n)}`;
export const dirUrl = (b) => `https://www.google.com/maps/dir/?api=1&destination=${b.lat},${b.lng}`;
export const igUrl = (v) => (/^https?:/i.test(v) ? v : `https://instagram.com/${String(v).replace(/^@/, '')}`);
export const webUrl = (v) => (/^https?:/i.test(v) ? v : `https://${v}`);

/** Short, readable discount code (no 0/O/1/I). */
export function makeCode() {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const r = crypto.getRandomValues(new Uint8Array(6));
  return 'TCR-' + [...r].map((x) => A[x % A.length]).join('');
}
