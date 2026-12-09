import { test } from 'node:test';
import assert from 'node:assert/strict';
import { suggest, scorePlace } from '../public/js/lib/now.js';

const P = [
  { id: 'antalya-museum', category: 'museum', coords: [36.886, 30.681] },
  { id: 'manavgat-waterfall', category: 'nature', coords: [36.79, 31.44] },
  { id: 'hidirlik-tower', category: 'history', coords: [36.884, 30.706] },
  { id: 'perge', category: 'history', coords: [36.96, 30.85] },
  { id: 'konyaalti', category: 'beach', coords: [36.86, 30.63] },
  { id: 'kaleici', category: 'neighborhood', coords: [36.885, 30.705] },
];
const base = { month: 7, origin: null, ratings: {} };

test('hot day: museum and waterfall first, with the right reasons', () => {
  const r = suggest(P, { ...base, hour: 13, temp: 35, rain: false });
  const ids = r.map((x) => x.place.id);
  assert.ok(ids.includes('antalya-museum') && ids.includes('manavgat-waterfall'));
  assert.equal(r.find((x) => x.place.id === 'manavgat-waterfall').why, 'hot_cool');
});
test('rain: indoor first, outdoor not suggested before it', () => {
  const r = suggest(P, { ...base, hour: 11, temp: 18, rain: true });
  assert.equal(r[0].place.id, 'antalya-museum'); assert.equal(r[0].why, 'rain_indoor');
});
test('17-20h: sunset spots win', () => {
  const r = suggest(P, { ...base, hour: 18, temp: 26, rain: false });
  assert.equal(r[0].why, 'sunset');
});
test('early morning: tour-group places are suggested to go early', () => {
  const r = suggest(P, { ...base, hour: 8, temp: 22, rain: false });
  assert.ok(r.some((x) => x.why === 'early'));
});
test('night: no museum, evening walk types', () => {
  const r = suggest(P, { ...base, hour: 22, temp: 20, rain: false });
  assert.ok(!r.some((x) => x.place.id === 'antalya-museum'));
  assert.equal(r[0].why, 'evening');
});
test('places with 5+ ratings (genel set) get ahead; distance is returned when origin known', () => {
  const ratings = { perge: { genel: 4.8 } };
  const a = scorePlace(P[3], { hour: 11, temp: 24, rain: false, month: 6, rating: ratings.perge });
  const b = scorePlace(P[3], { hour: 11, temp: 24, rain: false, month: 6 });
  assert.ok(a.score > b.score + 2);
  const r = suggest(P, { ...base, hour: 11, temp: 24, origin: [36.885, 30.705], ratings });
  assert.ok(r.every((x) => typeof x.km === 'number'));
});
test('works without weather (temp unknown) and returns 3', () => {
  assert.equal(suggest(P, { ...base, hour: 12, temp: null, rain: false }).length, 3);
});
