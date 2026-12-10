// Loads city data from /data/<city>/*.json. Files a city lists under "shared" are read from another city's folder.
import { DEFAULT_LANG } from './util.js';
import { applyItems } from './lib/content.js';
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

export const loadCities = () => getJson('cities.json');

/** Raw bundled file, without the admin-managed content merged in (the admin panel needs it to show defaults). */
export async function loadBaseFile(city, name) {
  const cities = await loadCities();
  const src = cities.cities.find((c) => c.id === city)?.shared?.[name] || city;
  return getJson(`${src}/${name}.json`);
}

/** City file with published admin content (new places/foods, edited texts) merged into places and food. */
export async function loadCityFile(city, name) {
  return applyItems(city, name, await loadBaseFile(city, name));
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
