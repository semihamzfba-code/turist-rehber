// Loads city data from /data/<city>/*.json (multi-city ready).
import { DEFAULT_LANG } from './util.js';
export { DEFAULT_LANG };

const cache = new Map();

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
export const loadCityFile = (city, name) => getJson(`${city}/${name}.json`);

export async function defaultCity() {
  const c = await loadCities();
  return c.default;
}
