import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import * as C from '../public/js/lib/cities.js';
import { hideSummary } from '../public/js/views/admin-cities.js';

const bundled = JSON.parse(readFileSync(new URL('../public/data/cities.json', import.meta.url), 'utf8'));
const ids = (l) => l.map((c) => c.id);

test('removed cities are gone from the bundle: list, data folders, photos', () => {
  const have = ids(bundled.cities);
  assert.deepEqual(have, ['antalya', 'istanbul', 'cappadocia', 'bodrum', 'izmir']);
  for (const gone of ['pamukkale', 'fethiye']) {
    assert.ok(!existsSync(new URL(`../public/data/${gone}`, import.meta.url)), `${gone} data folder`);
    assert.ok(!existsSync(new URL(`../public/img/cities/${gone}.webp`, import.meta.url)), `${gone} city photo`);
  }
  const m = JSON.parse(readFileSync(new URL('../public/img/manifest.json', import.meta.url), 'utf8'));
  for (const f of m.places) assert.ok(existsSync(new URL(`../public/img/places/${f}.webp`, import.meta.url)), `place photo ${f}`);
  for (const f of m.food) assert.ok(existsSync(new URL(`../public/img/food/${f}.webp`, import.meta.url)), `food photo ${f}`);
  const onDisk = readdirSync(new URL('../public/img/places', import.meta.url)).filter((x) => x.endsWith('.webp')).length;
  assert.equal(onDisk, m.places.length, 'no orphan place photos');
});

test('without settings every bundled city is listed in the bundled order', () => {
  const v = C.visibleCities(bundled, []);
  assert.deepEqual(ids(v.cities), ids(bundled.cities));
  assert.equal(v.default, bundled.default);
});

test('a hidden city disappears from the visible list; settings of unknown cities are ignored', () => {
  const v = C.visibleCities(bundled, [{ sehir: 'bodrum', yayinda: false, sira: 40 }, { sehir: 'pamukkale', yayinda: true, sira: 1 }]);
  assert.ok(!ids(v.cities).includes('bodrum'));
  assert.ok(!ids(v.cities).includes('pamukkale'));
  assert.equal(v.cities.length, bundled.cities.length - 1);
});

test('order follows sira; ties keep the bundled order; hidden default city falls back to the first visible one', () => {
  const rows = [{ sehir: 'izmir', yayinda: true, sira: 5 }, { sehir: 'antalya', yayinda: false, sira: 10 }];
  const v = C.visibleCities(bundled, rows);
  assert.equal(v.cities[0].id, 'izmir');
  assert.notEqual(v.default, 'antalya');
  assert.ok(ids(v.cities).includes(v.default));
});

test('hiding every city keeps them all (the app is never empty)', () => {
  const rows = bundled.cities.map((c, i) => ({ sehir: c.id, yayinda: false, sira: i }));
  assert.equal(C.visibleCities(bundled, rows).cities.length, bundled.cities.length);
});

test('moveCity swaps neighbours and renumbers; nothing happens at the ends', () => {
  const list = C.applySettings(bundled.cities, []);
  const rows = C.moveCity(list, 'istanbul', -1);
  assert.deepEqual(rows.slice(0, 2).map((r) => r.sehir), ['istanbul', 'antalya']);
  assert.deepEqual(rows.map((r) => r.sira), [10, 20, 30, 40, 50]);
  assert.equal(C.moveCity(list, 'antalya', -1), null);
  assert.equal(C.moveCity(list, list.at(-1).id, 1), null);
  const next = C.applySettings(bundled.cities, rows);
  assert.equal(next[0].id, 'istanbul');
});

test('withPublished flips one city and keeps order and the other flags', () => {
  const list = C.applySettings(bundled.cities, [{ sehir: 'bodrum', yayinda: false, sira: 40 }]);
  const rows = C.withPublished(list, 'izmir', false);
  assert.equal(rows.find((r) => r.sehir === 'izmir').yayinda, false);
  assert.equal(rows.find((r) => r.sehir === 'bodrum').yayinda, false);
  assert.equal(rows.find((r) => r.sehir === 'antalya').yayinda, true);
});

test('clean drops malformed rows', () => {
  assert.deepEqual(C.clean([null, { sehir: 'X Y' }, { sehir: 'ok-city', yayinda: false, sira: '7' }, { sehir: 'a' }]), [{ sehir: 'ok-city', yayinda: false, sira: 7 }]);
  assert.deepEqual(C.clean('nope'), []);
});

test('the hide confirmation shows the counts and says nothing is deleted', () => {
  const t = hideSummary('Bodrum', { yer: 6, yemek: 9, isletme: 3, etkinlik: 0 });
  assert.match(t, /6 yer, 9 yemek, 3 işletme gizlenecek/);
  assert.match(t, /SİLİNMEZ/);
  assert.match(hideSummary('X', { yer: null, yemek: 1, isletme: null, etkinlik: 2 }), /\? yer, 1 yemek, \? işletme, 2 etkinlik/);
});

test('guncelleme-005.sql: admin-only writes, no destructive statements, within 150 lines', () => {
  const sql = readFileSync(new URL('../supabase/guncelleme-005.sql', import.meta.url), 'utf8');
  assert.ok(sql.split('\n').length <= 150);
  assert.match(sql, /enable row level security/);
  for (const p of ['sehir_ekle', 'sehir_guncelle', 'sehir_sil']) assert.match(sql, new RegExp(`create policy ${p}[^;]*ben_admin`));
  assert.match(sql, /create policy sehir_oku[^;]*using \(true\)/);
  const code = sql.split('\n').filter((l) => !l.trim().startsWith('--')).join('\n');
  assert.ok(!/\b(delete\s+from|truncate|drop\s+table|drop\s+column|alter\s+table[^;]*drop)\b/i.test(code));
  const chk = readFileSync(new URL('../supabase/kontrol-sehir-kaldirma.sql', import.meta.url), 'utf8');
  assert.ok(!/\b(delete|update|insert|truncate|drop|alter)\b/i.test(chk.split('\n').filter((l) => !l.trim().startsWith('--')).join('\n')), 'check query is read-only');
});
