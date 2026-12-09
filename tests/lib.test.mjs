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

import { resolveTheme, THEMES, SIZES } from '../public/js/lib/prefs.js';
import { BufferSource } from '../public/js/lib/offlinemap.js';

test('theme resolution follows the device only in auto mode', () => {
  assert.equal(resolveTheme('auto', true), 'dark');
  assert.equal(resolveTheme('auto', false), 'light');
  assert.equal(resolveTheme('light', true), 'light');
  assert.equal(resolveTheme('dark', false), 'dark');
  assert.deepEqual(THEMES, ['auto', 'light', 'dark']);
  assert.deepEqual(SIZES, ['normal', 'large', 'xlarge']);
});

test('offline map buffer source serves byte ranges', async () => {
  const src = new BufferSource(new Uint8Array([0, 1, 2, 3, 4, 5]).buffer);
  const { data } = await src.getBytes(2, 3);
  assert.deepEqual([...new Uint8Array(data)], [2, 3, 4]);
});

test('bundled map is a PMTiles v3 archive within the size budget', () => {
  const f = new URL('../public/data/map/antalya.pmtiles', import.meta.url);
  const head = readFileSync(f).subarray(0, 8);
  assert.equal(head.subarray(0, 7).toString('latin1'), 'PMTiles');
  assert.equal(head[7], 3);
  assert.ok(readFileSync(f).length < 60 * 1024 * 1024);
});

import { isSponsored, sortSponsored, partnerUrl } from '../public/js/lib/sponsor.js';
import { buildMessage, whatsappUrl } from '../public/js/views/business.js';
import { CONFIG, isSet, whatsappOk, emailOk } from '../public/js/config.js';
import { fill } from '../public/js/views/legal.js';

test('sponsored places show first until their end date, then drop back', () => {
  const day = new Date(2027, 0, 10); // 2027-01-10
  const places = [
    { id: 'a', one_cikan: false, one_cikan_bitis: null },
    { id: 'b', one_cikan: true, one_cikan_bitis: '2027-01-10' },
    { id: 'c', one_cikan: true, one_cikan_bitis: '2027-01-09' },
    { id: 'd', one_cikan: true, one_cikan_bitis: '2027-06-30' },
  ];
  assert.deepEqual(places.map((p) => isSponsored(p, day)), [false, true, false, true]);
  assert.deepEqual(sortSponsored(places, day).map((p) => p.id), ['b', 'd', 'a', 'c']);
  assert.equal(isSponsored({ one_cikan: true, one_cikan_bitis: 'garbage' }, day), false);
});

test('shipped data has no sponsored places or partner links yet (nothing invented)', () => {
  for (const p of data('places')) {
    assert.equal(p.one_cikan, false, p.id);
    assert.equal(p.ortaklik_linki, '', p.id);
  }
});

test('partner links must be https', () => {
  assert.equal(partnerUrl({ ortaklik_linki: '' }), null);
  assert.equal(partnerUrl({ ortaklik_linki: 'http://x.example/a' }), null);
  assert.equal(partnerUrl({ ortaklik_linki: 'javascript:alert(1)' }), null);
  assert.equal(partnerUrl({ ortaklik_linki: 'https://x.example/a?b=1' }), 'https://x.example/a?b=1');
});

test('business message and WhatsApp link are built on the device and encoded', () => {
  const msg = buildMessage({ name: 'Café Ay', type: 'restaurant / café', area: '', contact: '+90 000', website: '', about: 'Line1\nLine2 & more', sponsored: true }, 'tr');
  assert.match(msg, /Business name: Café Ay/);
  assert.doesNotMatch(msg, /Area/);
  assert.match(msg, /sponsored placement/);
  const url = whatsappUrl('905000000000', msg);
  assert.ok(url.startsWith('https://wa.me/905000000000?text='));
  assert.ok(!url.slice(30).includes(' ') && !url.includes('\n'));
});

test('contact placeholders are recognised as unset, so no broken links are shown', () => {
  assert.equal(isSet(CONFIG.whatsapp), false);
  assert.equal(isSet(CONFIG.email), false);
  assert.equal(isSet('905321112233'), true);
  assert.equal(whatsappOk('905321112233'), true);
  assert.equal(whatsappOk('YER_TUTUCU'), false);
  assert.equal(emailOk('a@b.co'), true);
  assert.equal(emailOk('YER_TUTUCU'), false);
  assert.equal(fill('Mail {email} / {controller}', (k) => (k === 'legal.unset' ? '[x]' : k)), 'Mail [x] / [x]');
});

test('premium stays a placeholder', () => assert.equal(CONFIG.premiumEnabled, false));
