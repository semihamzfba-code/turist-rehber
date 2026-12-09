import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { normalize, buildIndex, search } from '../public/js/lib/search.js';
import { haversineKm, byDistance, formatKm } from '../public/js/lib/geo.js';
import * as store from '../public/js/lib/store.js';

const data = (f) => JSON.parse(readFileSync(new URL(`../public/data/antalya/${f}.json`, import.meta.url)));
const mem = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };

test('normalize folds accents, Turkish dotless i and case', () => {
  assert.equal(normalize('Kaleiçi'), 'kaleici');
  assert.equal(normalize('ISPARTA ılık İyi'), 'isparta ilik iyi');
  assert.equal(normalize('Ёлка Straße'), 'елка strasse');
});

test('search finds places, food and phrases across languages', () => {
  const idx = buildIndex({ places: data('places'), food: data('food'), phrases: data('phrases') }, 'en');
  assert.equal(search(idx, 'kaleici')[0].id, 'kaleici');
  assert.equal(search(idx, 'Калеичи')[0].id, 'kaleici'); // Russian name, English UI
  assert.ok(search(idx, 'piyaz').some((r) => r.type === 'food'));
  assert.ok(search(idx, 'thank you').some((r) => r.type === 'phrase' && r.title === 'Teşekkür ederim'));
  assert.ok(search(idx, 'tesekkur').some((r) => r.type === 'phrase'));
  assert.deepEqual(search(idx, '   '), []);
  assert.deepEqual(search(idx, 'zzzzqqq'), []);
});

test('haversine and byDistance', () => {
  assert.ok(Math.abs(haversineKm([36.88, 30.70], [36.88, 30.70])) < 1e-9);
  const d = haversineKm([36.8855, 30.705], [36.9609, 30.8537]); // Kaleiçi -> Perge
  assert.ok(d > 10 && d < 20, `got ${d}`);
  const places = data('places');
  const rows = byDistance(places, [36.8855, 30.705]);
  assert.equal(rows[0].place.id, 'kaleici');
  assert.ok(rows.every((r, i) => i === 0 || rows[i - 1].km <= r.km));
  assert.ok(!rows.some((r) => r.place.coords == null));
  assert.equal(formatKm(2.345, 'en'), '2.3 km');
  assert.equal(formatKm(2.345, 'de'), '2,3 km');
  assert.equal(formatKm(48.7, 'en'), '49 km');
});

test('store: favourites and route order', () => {
  const s = mem();
  assert.deepEqual(store.favourites(s), []);
  store.toggleFav('a', s); store.toggleFav('b', s);
  assert.deepEqual(store.favourites(s), ['a', 'b']);
  store.toggleFav('a', s);
  assert.deepEqual(store.favourites(s), ['b']);
  ['x', 'y', 'z'].forEach((id) => store.toggleRoute(id, s));
  store.moveInRoute('z', -1, s);
  assert.deepEqual(store.myRoute(s), ['x', 'z', 'y']);
  store.moveInRoute('x', -1, s); // already first
  assert.deepEqual(store.myRoute(s), ['x', 'z', 'y']);
  store.prune(['x', 'y', 'b'], s);
  assert.deepEqual(store.myRoute(s), ['x', 'y']);
  assert.deepEqual(store.favourites(s), ['b']);
  s.setItem('favs.v1', '{oops');
  assert.deepEqual(store.favourites(s), []);
});
