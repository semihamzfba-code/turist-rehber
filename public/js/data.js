// Loads city data from /data/<city>/*.json. Files a city lists under "shared" are read from another city's folder.
import { DEFAULT_LANG } from './util.js';
import { applyItems } from './lib/content.js';
import { visibleCities, applySettings, getCitySettings } from './lib/cities.js';
export { DEFAULT_LANG };

const cache = new Map();
const CITY_KEY = 'city';
const listeners = new Set();

async function getJson(rel) {
  if (!cache.has(rel)) {
    cache.set(rel, fetch(new URL(`../data/${rel}`, import.meta.url)).then((r) => {
      if (!r.ok) throw new Error(`${rel}: ${r.status}`);
      return r.json();
    }));
  }
  return cache.get(rel);
}

const bundledCities = () => getJson('cities.json');

/** The published cities in the configured order (the admin can hide or reorder them; offline the last known list is used). */
export const loadCities = async () => visibleCities(await bundledCities(), getCitySettings());

/** Every bundled city with its published flag and order, for the admin "city management" screen. */
export const loadAllCities = async () => applySettings((await bundledCities()).cities, getCitySettings());

/** Raw bundled file, without the admin-managed content merged in (the admin panel needs it to show defaults). */
export async function loadBaseFile(city, name) {
  const cities = await bundledCities(); // a hidden city keeps working for the admin; only the visible list is filtered
  const src = cities.cities.find((c) => c.id === city)?.shared?.[name] || city;
  const list = await getJson(`${src}/${name}.json`);
  return name === 'food' ? resolveRefs(list, cities.cities, city) : list;
}

/** A food entry {"ref": "<id>"} reuses the one record of another city (e.g. Alanya shows Antalya's gülüklü çorba), so photos are shared. */
async function resolveRefs(list, cityList, city) {
  if (!list.some((f) => f.ref)) return list;
  const pools = await Promise.all(cityList.filter((c) => c.id !== city).map((c) => getJson(`${c.shared?.food || c.id}/food.json`).catch(() => [])));
  const all = pools.flat();
  return list.map((f) => (f.ref ? all.find((x) => x.id === f.ref) : f)).filter(Boolean);
}

/** City file with published admin content (new places/foods, edited texts) merged into places and food. */
export async function loadCityFile(city, name) {
  const list = applyItems(city, name, await loadBaseFile(city, name));
  // Route ids repeat across cities ("one-day"), so a route's photos are stored under a city-prefixed id (pid), e.g. "antalya-one-day".
  return name === 'routes' && Array.isArray(list) ? list.map((r) => ({ ...r, pid: `${city}-${r.id}` })) : list;
}

/** The city the user picked (saved on this device), or the default city. */
export async function defaultCity() {
  const c = await loadCities();
  let saved = null;
  try { saved = localStorage.getItem(CITY_KEY); } catch { /* storage may be blocked */ }
  return c.cities.some((x) => x.id === saved) ? saved : c.default;
}

export function setCity(id, { silent = false } = {}) {
  try { localStorage.setItem(CITY_KEY, id); } catch { /* ignore */ }
  if (!silent) listeners.forEach((fn) => fn(id));
}
export const onCityChange = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };

/** Places of every city (each with a `city` field): favourites and "my route" can span cities. */
export async function loadAllPlaces() {
  const cities = await loadCities();
  const lists = await Promise.all(cities.cities.map(async (c) => (await loadCityFile(c.id, 'places')).map((p) => ({ ...p, city: c.id }))));
  return lists.flat();
}
