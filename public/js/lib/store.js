// Device-local storage for favourites and "my route". Nothing leaves the device.
const FAV = 'favs.v1';
const ROUTE = 'myroute.v1';

function read(key, storage) {
  try {
    const v = JSON.parse(storage.getItem(key));
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : [];
  } catch { return []; }
}
function write(key, list, storage) {
  try { storage.setItem(key, JSON.stringify(list)); } catch { /* storage may be blocked */ }
  return list;
}
const ls = () => globalThis.localStorage;

export const favourites = (s = ls()) => read(FAV, s);
export const myRoute = (s = ls()) => read(ROUTE, s);
export const isFav = (id, s = ls()) => favourites(s).includes(id);
export const inRoute = (id, s = ls()) => myRoute(s).includes(id);

export function toggleFav(id, s = ls()) {
  const l = favourites(s);
  return write(FAV, l.includes(id) ? l.filter((x) => x !== id) : [...l, id], s);
}
export function toggleRoute(id, s = ls()) {
  const l = myRoute(s);
  return write(ROUTE, l.includes(id) ? l.filter((x) => x !== id) : [...l, id], s);
}
export function moveInRoute(id, delta, s = ls()) {
  const l = myRoute(s);
  const i = l.indexOf(id);
  const j = i + delta;
  if (i < 0 || j < 0 || j >= l.length) return l;
  [l[i], l[j]] = [l[j], l[i]];
  return write(ROUTE, l, s);
}
/** Drop ids that no longer exist in the data. */
export function prune(validIds, s = ls()) {
  const ok = new Set(validIds);
  write(FAV, favourites(s).filter((x) => ok.has(x)), s);
  write(ROUTE, myRoute(s).filter((x) => ok.has(x)), s);
}
