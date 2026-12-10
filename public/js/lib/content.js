// Admin-managed content layer: extra/replacement photos with captions and credits, new foods/places, edited texts.
// Rows come from Supabase (tables icerik_fotograflari, icerik_ogeleri). The last good copy is kept in localStorage so the app
// shows the last saved state offline; any failure leaves that copy untouched. Pure functions here are covered by unit tests.
import { rest } from './supa.js';

const KEY = 'content.v1';
export const NEW_ID = /^[a-z0-9-]{1,80}$/;
const grp = (tur) => (tur === 'icecek' ? 'yemek' : tur); // photos of drinks and foods share one id space
const DEF_DIR = { yer: 'places', yemek: 'food', icecek: 'food' };

let rows = { photos: [], items: [] };
let index = new Map();
let byUrl = new Map();
let SOURCES = {};

function readLocal() {
  try {
    const s = JSON.parse(globalThis.localStorage?.getItem(KEY));
    if (s && Array.isArray(s.photos) && Array.isArray(s.items)) return s;
  } catch { /* ignore */ }
  return null;
}

export function defaultPaths(tur, id) {
  const d = DEF_DIR[tur];
  return d ? { src: `img/${d}/${id}.webp`, thumb: `img/${d}/s/${id}.webp`, key: `${d}/${id}` } : null;
}

/** Replaces the content rows (used after a refresh, and by tests). */
export function setContent(photos = [], items = []) {
  rows = { photos, items };
  index = new Map();
  byUrl = new Map();
  for (const r of photos) {
    const k = `${grp(r.tur)}:${r.oge_id}`;
    if (!index.has(k)) index.set(k, []);
    index.get(k).push(r);
    const ai = r.kaynak_turu === 'yapay-zeka';
    if (r.varsayilan) { const d = defaultPaths(r.tur, r.oge_id); if (d) { byUrl.set(d.src, { ai }); byUrl.set(d.thumb, { ai }); } }
    else { byUrl.set(r.url, { ai }); if (r.thumb) byUrl.set(r.thumb, { ai }); }
  }
  for (const l of index.values()) l.sort((a, b) => a.sira - b.sira || String(a.created_at).localeCompare(String(b.created_at)));
}
export const setSources = (s) => { SOURCES = s && typeof s === 'object' ? s : {}; };
export const getSources = () => SOURCES;
export const getRows = () => rows;
export const metaFor = (src) => byUrl.get(src) || null;

const SOURCE_LABEL = { kendi: 'Kendi çekimim', 'yapay-zeka': 'Yapay zekâ', unsplash: 'Unsplash', pexels: 'Pexels', pixabay: 'Pixabay', wikimedia: 'Wikimedia', isletme: 'İşletme izniyle', diger: 'Diğer' };
export const SOURCE_TYPES = Object.entries(SOURCE_LABEL);
const NO_CREDIT = new Set(['kendi', 'yapay-zeka']);

/** Author credit shown in small print under a photo (null when none is needed). */
export function creditOf(row, fallback) {
  if (row && !row.varsayilan) return row.fotografci && !NO_CREDIT.has(row.kaynak_turu) ? { name: row.fotografci, link: row.kaynak_link || null, lic: row.lisans || '' } : null;
  const s = row && row.fotografci ? { a: row.fotografci, l: row.kaynak_link, lic: row.lisans, t: row.kaynak_turu } : fallback;
  if (!s || !s.a || NO_CREDIT.has(s.t)) return null;
  return { name: s.a, link: s.l || null, lic: s.lic || '' };
}

/** The photos of one item in display order. `def` is the bundled default photo ({src, thumb, key}) or null if the file does not exist. */
export function photosFor(tur, id, def = defaultPaths(tur, id)) {
  const list = index.get(`${grp(tur)}:${id}`) || [];
  const dr = list.find((r) => r.varsayilan);
  const out = [];
  if (def && !(dr && dr.gizli)) out.push({ src: def.src, thumb: def.thumb, caption: dr?.aciklama || {}, ai: dr?.kaynak_turu === 'yapay-zeka', credit: creditOf(dr, SOURCES[def.key]), isDefault: true, row: dr || null, sira: dr ? dr.sira : 0 });
  for (const r of list) if (!r.varsayilan) out.push({ src: r.url, thumb: r.thumb || r.url, caption: r.aciklama || {}, ai: r.kaynak_turu === 'yapay-zeka', credit: creditOf(r), isDefault: false, row: r, sira: r.sira });
  return out.sort((a, b) => a.sira - b.sira);
}

export const slug = (s) => String(s || '').toLowerCase().replace(/ı/g, 'i').normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
export function newId(name, taken) {
  const base = `x-${slug(name) || 'yeni'}`;
  let id = base; let n = 2;
  while (taken.includes(id)) id = `${base}-${n++}`;
  return id;
}

const today = () => new Date().toISOString().slice(0, 10);
const PLACE_BASE = () => ({ category: 'town', duration: [1, 2], coords: null, coords_approx: false, name: {}, summary: {}, ozet: {}, best_time: {}, getting_there: {}, accessibility: {}, entry: { fee: 'free', verified: false, note: {}, written: today() } });
const FOOD_BASE = () => ({ category: 'other', local: false, vegetarian: false, allergens: [], tags: [], name: {}, description: {} });

/** Complete item for the app from the stored fields of a brand-new item. */
export function buildItem(file, row) {
  const base = file === 'places' ? PLACE_BASE() : FOOD_BASE();
  const v = row.veri || {};
  const item = { ...base, ...v, id: row.oge_id, custom: true };
  if (file === 'places') item.entry = { ...base.entry, ...(v.entry || {}), verified: false };
  if (!item.ozet || !Object.keys(item.ozet).length) item.ozet = item.summary;
  return item;
}

/** Merges published content rows into a city's places/food list: new items are appended, edited fields replace the defaults. */
export function applyItems(city, file, list) {
  const kinds = file === 'places' ? ['yer'] : file === 'food' ? ['yemek', 'icecek'] : null;
  if (!kinds || !Array.isArray(list)) return list;
  const rs = rows.items.filter((r) => r.sehir === city && kinds.includes(r.tur) && r.yayin !== false);
  if (!rs.length) return list;
  const edits = new Map(rs.filter((r) => !r.ozel).map((r) => [r.oge_id, r.veri || {}]));
  const out = list.map((x) => (edits.has(x.id) ? { ...x, ...edits.get(x.id), id: x.id } : x));
  for (const r of rs) if (r.ozel && !list.some((x) => x.id === r.oge_id)) out.push(buildItem(file, r));
  return out;
}

/** Fetches the published rows. On any failure (offline, tables not created yet) the last saved copy stays. Returns true if rows changed. */
export async function refreshContent() {
  const [p, i] = await Promise.all([rest('icerik_fotograflari?select=*&yayin=eq.true&order=sira.asc'), rest('icerik_ogeleri?select=*&yayin=eq.true')]);
  if (!Array.isArray(p) || !Array.isArray(i)) return false;
  const changed = JSON.stringify(rows) !== JSON.stringify({ photos: p, items: i });
  setContent(p, i);
  try { globalThis.localStorage?.setItem(KEY, JSON.stringify({ photos: p, items: i })); } catch { /* storage full or blocked */ }
  return changed;
}

const saved = readLocal();
if (saved) setContent(saved.photos, saved.items);

/** Only the top-level fields of `edited` that differ from `base` (what is stored as an override). */
export const canon = (v) => JSON.stringify(v, (_, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1))) : x));
export function diffFields(base, edited) {
  const out = {};
  for (const [k, v] of Object.entries(edited)) if (canon(v) !== canon(base?.[k])) out[k] = v;
  return out;
}

/** Keeps only non-empty strings of a {lang: text} object (empty languages fall back to English in the app). */
export function cleanLoc(o) {
  return Object.fromEntries(Object.entries(o || {}).map(([l, v]) => [l, String(v ?? '').trim()]).filter(([, v]) => v));
}

/** Photo list for the admin screen: like photosFor, but the hidden default photo stays in the list (flagged). */
export function adminEntries(tur, id, def, allRows) {
  const list = allRows.filter((r) => grp(r.tur) === grp(tur) && r.oge_id === id);
  const dr = list.find((r) => r.varsayilan);
  const out = [];
  if (def) out.push({ key: 'default', isDefault: true, hidden: !!dr?.gizli, src: def.src, thumb: def.thumb, row: dr || null, sira: dr ? dr.sira : 0, source: SOURCES[def.key] || null });
  for (const r of list) if (!r.varsayilan) out.push({ key: r.id, isDefault: false, hidden: r.yayin === false, src: r.url, thumb: r.thumb || r.url, row: r, sira: r.sira, source: null });
  return out.sort((a, b) => a.sira - b.sira);
}

/** Effective permission status of an entry (a stored row wins over the bundled source list). */
export const izinOf = (e) => e.row?.izin || (e.source ? e.source.i : 'kontrol');
