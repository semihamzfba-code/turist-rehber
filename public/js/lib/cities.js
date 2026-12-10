// City settings managed in the admin panel (table sehir_ayarlari): which cities are published and their order.
// The bundled public/data/cities.json lists every city the app ships with; this layer only hides and reorders them.
// The last good copy is kept in localStorage, so offline the app uses the last known city list. Pure functions are unit-tested.
import { rest } from './supa.js';

const KEY = 'cities.v1';
let settings = [];

function readLocal() {
  try {
    const s = JSON.parse(globalThis.localStorage?.getItem(KEY));
    if (Array.isArray(s)) return clean(s);
  } catch { /* ignore */ }
  return null;
}

/** Keeps only well-formed rows: {sehir, yayinda, sira}. */
export function clean(rows) {
  return (Array.isArray(rows) ? rows : [])
    .filter((r) => r && typeof r.sehir === 'string' && /^[a-z0-9-]{2,40}$/.test(r.sehir))
    .map((r) => ({ sehir: r.sehir, yayinda: r.yayinda !== false, sira: Number.isFinite(Number(r.sira)) ? Number(r.sira) : 100 }));
}

export const getCitySettings = () => settings;
export function setCitySettings(rows) { settings = clean(rows); }

/** Every bundled city with its setting applied, in the configured order: [{...city, published, order}]. Unknown ids in the settings are ignored. */
export function applySettings(all, rows) {
  const by = new Map(clean(rows).map((r) => [r.sehir, r]));
  return all
    .map((c, i) => ({ ...c, published: by.get(c.id)?.yayinda !== false, order: by.get(c.id)?.sira ?? (i + 1) * 10, _i: i }))
    .sort((a, b) => a.order - b.order || a._i - b._i)
    .map(({ _i, ...c }) => c);
}

/** The cities.json shape with only the published cities, in order. The app never ends up with no city: if every one is hidden, all stay. */
export function visibleCities(bundled, rows) {
  const list = applySettings(bundled.cities, rows);
  const shown = list.filter((c) => c.published);
  const use = shown.length ? shown : list;
  const def = use.some((c) => c.id === bundled.default) ? bundled.default : use[0].id;
  return { ...bundled, default: def, cities: use.map(({ published, order, ...c }) => c) };
}

/** Next settings rows after moving city `id` one step (dir -1 up, +1 down) in `list` (output of applySettings). Null at the ends. */
export function moveCity(list, id, dir) {
  const i = list.findIndex((c) => c.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= list.length) return null;
  const ids = list.map((c) => c.id);
  [ids[i], ids[j]] = [ids[j], ids[i]];
  return ids.map((x, k) => ({ sehir: x, yayinda: list.find((c) => c.id === x).published, sira: (k + 1) * 10 }));
}

/** Rows after switching city `id` to `published`, keeping the current order. */
export const withPublished = (list, id, published) => list.map((c, k) => ({ sehir: c.id, yayinda: c.id === id ? published : c.published, sira: (k + 1) * 10 }));

/** Fetches the settings. On any failure (offline, table not created yet) the last saved copy stays. Returns true if the settings changed. */
export async function refreshCitySettings() {
  const r = await rest('sehir_ayarlari?select=sehir,yayinda,sira');
  if (!Array.isArray(r)) return false;
  const next = clean(r);
  const changed = JSON.stringify(next) !== JSON.stringify(settings);
  settings = next;
  try { globalThis.localStorage?.setItem(KEY, JSON.stringify(next)); } catch { /* storage full or blocked */ }
  return changed;
}

/** Saves rows to the database (admins only; enforced by RLS). Returns true on success and updates the local copy. */
export async function saveCitySettings(rows) {
  const r = await rest('sehir_ayarlari?on_conflict=sehir', { method: 'POST', body: clean(rows), prefer: 'resolution=merge-duplicates,return=minimal' });
  if (r === null) return false;
  settings = clean(rows);
  try { globalThis.localStorage?.setItem(KEY, JSON.stringify(settings)); } catch { /* ignore */ }
  return true;
}

settings = readLocal() || [];
