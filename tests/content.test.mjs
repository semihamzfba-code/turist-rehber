import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import * as C from '../public/js/lib/content.js';
import { parse as parseSources } from '../scripts/gen-photo-sources.mjs';

const row = (o) => ({ id: 'r' + Math.random(), tur: 'yer', oge_id: 'aspendos', sira: 100, aciklama: {}, kaynak_turu: 'kendi', izin: 'izinli', yayin: true, varsayilan: false, gizli: false, created_at: '2026-01-01', ...o });
const def = { src: 'img/places/aspendos.webp', thumb: 'img/places/s/aspendos.webp', key: 'places/aspendos' };

test('without admin content the bundled photo is the only one', () => {
  C.setContent([], []);
  const l = C.photosFor('yer', 'aspendos', def);
  assert.equal(l.length, 1);
  assert.equal(l[0].src, def.src);
  assert.equal(C.photosFor('yer', 'aspendos', null).length, 0);
});

test('photos are ordered by sira; the first one is the cover; captions and credits travel with each photo', () => {
  C.setSources({ 'places/aspendos': { t: 'wikimedia', a: 'Jane Doe', l: 'https://commons.wikimedia.org/x', lic: 'CC BY 4.0', i: 'serbest' } });
  C.setContent([
    row({ url: 'https://x/b.webp', thumb: 'https://x/b-s.webp', sira: 20, aciklama: { tr: 'B', en: 'B en' }, kaynak_turu: 'wikimedia', fotografci: 'Ali' }),
    row({ url: 'https://x/a.webp', sira: 10, aciklama: { tr: 'A', en: 'A en' }, kaynak_turu: 'kendi', fotografci: 'Me' }),
  ], []);
  const l = C.photosFor('yer', 'aspendos', def);
  assert.deepEqual(l.map((p) => p.src), [def.src, 'https://x/a.webp', 'https://x/b.webp']); // default has sira 0
  assert.equal(l[0].credit.name, 'Jane Doe'); // bundled Wikimedia photo keeps its author credit
  assert.equal(l[1].credit, null); // own photo: no credit line
  assert.equal(l[2].credit.name, 'Ali');
  assert.equal(l[2].thumb, 'https://x/b-s.webp');
  assert.equal(l[1].thumb, 'https://x/a.webp'); // no thumb stored -> the photo itself
  // moving the default photo behind the others via its own row
  C.setContent([row({ varsayilan: true, sira: 30 }), row({ url: 'https://x/a.webp', sira: 10 })], []);
  assert.deepEqual(C.photosFor('yer', 'aspendos', def).map((p) => p.src), ['https://x/a.webp', def.src]);
});

test('a hidden default photo disappears; restoring brings it back', () => {
  C.setContent([row({ varsayilan: true, gizli: true })], []);
  assert.equal(C.photosFor('yer', 'aspendos', def).length, 0);
  C.setContent([row({ varsayilan: true, gizli: false })], []);
  assert.equal(C.photosFor('yer', 'aspendos', def).length, 1);
});

test('AI photos are flagged (representative-image label) and carry no author credit', () => {
  C.setContent([row({ url: 'https://x/ai.webp', kaynak_turu: 'yapay-zeka', fotografci: 'Model' })], []);
  const p = C.photosFor('yer', 'aspendos', null)[0];
  assert.equal(p.ai, true);
  assert.equal(p.credit, null);
  assert.equal(C.metaFor('https://x/ai.webp').ai, true);
  assert.equal(C.metaFor('https://x/other.webp'), null);
});

test('drinks and foods share one photo id space; routes are separate', () => {
  C.setContent([row({ tur: 'icecek', oge_id: 'ayran-tea', url: 'https://x/d.webp' }), row({ tur: 'rota', oge_id: 'ayran-tea', url: 'https://x/r.webp' })], []);
  assert.equal(C.photosFor('yemek', 'ayran-tea', null).length, 1);
  assert.equal(C.photosFor('rota', 'ayran-tea', null)[0].src, 'https://x/r.webp');
  assert.equal(C.photosFor('yer', 'ayran-tea', null).length, 0);
});

test('unpublished rows are not shown in the app, but the admin list keeps hidden and draft photos', () => {
  const rows = [row({ varsayilan: true, gizli: true, id: 'd1' }), row({ url: 'https://x/z.webp', yayin: false, id: 'z1' })];
  const a = C.adminEntries('yer', 'aspendos', def, rows);
  assert.equal(a.length, 2);
  assert.equal(a.find((e) => e.key === 'default').hidden, true);
  assert.equal(a.find((e) => e.key === 'z1').hidden, true);
});

test('permission status: a stored row wins over the bundled source list', () => {
  C.setSources({ 'places/aspendos': { t: 'wikimedia', a: 'x', i: 'kontrol' } });
  const [e] = C.adminEntries('yer', 'aspendos', def, []);
  assert.equal(C.izinOf(e), 'kontrol');
  const [e2] = C.adminEntries('yer', 'aspendos', def, [row({ varsayilan: true, izin: 'izinli' })]);
  assert.equal(C.izinOf(e2), 'izinli');
});

test('new items are appended; edited fields replace the bundled ones; other cities are untouched', () => {
  const places = [{ id: 'a', name: { en: 'A', tr: 'A' }, ozet: { en: 'old' }, category: 'history' }];
  C.setContent([], [
    { tur: 'yer', sehir: 'antalya', oge_id: 'a', ozel: false, yayin: true, veri: { ozet: { en: 'new', tr: 'yeni' } } },
    { tur: 'yer', sehir: 'antalya', oge_id: 'x-new', ozel: true, yayin: true, veri: { name: { en: 'New', tr: 'Yeni' }, summary: { en: 'S' }, category: 'beach', coords: [36, 30] } },
    { tur: 'yer', sehir: 'bodrum', oge_id: 'x-other', ozel: true, yayin: true, veri: { name: { en: 'O', tr: 'O' } } },
    { tur: 'yer', sehir: 'antalya', oge_id: 'x-draft', ozel: true, yayin: false, veri: { name: { en: 'D', tr: 'D' } } },
  ]);
  const out = C.applyItems('antalya', 'places', places);
  assert.deepEqual(out.map((x) => x.id), ['a', 'x-new']);
  assert.equal(out[0].ozet.en, 'new');
  assert.equal(out[0].category, 'history'); // untouched field stays
  assert.equal(out[1].custom, true);
  assert.equal(out[1].entry.verified, false); // a new place never claims verified information
  assert.deepEqual(out[1].ozet, { en: 'S' }); // short summary falls back to the description
  assert.equal(C.applyItems('antalya', 'routes', places), places); // other files are not touched
  assert.equal(C.applyItems('izmir', 'places', places), places);
});

test('new foods get safe defaults', () => {
  C.setContent([], [{ tur: 'icecek', sehir: 'izmir', oge_id: 'x-boza', ozel: true, yayin: true, veri: { name: { en: 'Boza', tr: 'Boza' }, description: { en: 'd' }, category: 'drink' } }]);
  const [f] = C.applyItems('izmir', 'food', []);
  assert.equal(f.local, false);
  assert.deepEqual(f.allergens, []);
  assert.deepEqual(f.tags, []);
});

test('ids, diffs and cleaning', () => {
  assert.equal(C.slug('Çiğ Köfte & Ayran!'), 'cig-kofte-ayran');
  assert.equal(C.newId('Boza', []), 'x-boza');
  assert.equal(C.newId('Boza', ['x-boza', 'x-boza-2']), 'x-boza-3');
  assert.ok(C.NEW_ID.test(C.newId('Çok uzun ' + 'ad '.repeat(40), [])));
  assert.deepEqual(C.diffFields({ a: 1, b: { x: 1 } }, { a: 1, b: { x: 2 }, c: 3 }), { b: { x: 2 }, c: 3 });
  assert.deepEqual(C.diffFields({ a: 1 }, { a: 1 }), {});
  assert.deepEqual(C.cleanLoc({ tr: ' a ', en: '', de: '  ' }), { tr: 'a' });
});

test('offline or missing tables keep the last saved content and never throw', async () => {
  C.setContent([row({ url: 'https://x/keep.webp' })], []);
  const real = globalThis.fetch;
  globalThis.fetch = async () => { throw new TypeError('offline'); };
  try { assert.equal(await C.refreshContent(), false); } finally { globalThis.fetch = real; }
  assert.equal(C.photosFor('yer', 'aspendos', null)[0].src, 'https://x/keep.webp');
  globalThis.fetch = async () => ({ ok: false, status: 404, text: async () => '' });
  try { assert.equal(await C.refreshContent(), false); } finally { globalThis.fetch = real; }
  assert.equal(C.photosFor('yer', 'aspendos', null).length, 1);
});

test('KAYNAKLAR.md is parsed into per-photo sources incl. links with parentheses', () => {
  const s = parseSources(readFileSync(new URL('../KAYNAKLAR.md', import.meta.url), 'utf8'));
  const ids = JSON.parse(readFileSync(new URL('../public/img/manifest.json', import.meta.url), 'utf8'));
  for (const id of ids.places) assert.ok(s[`places/${id}`], `no source for places/${id}`);
  for (const id of ids.food) assert.ok(s[`food/${id}`], `no source for food/${id}`);
  assert.equal(ids.places.length + ids.food.length, 0, 'no bundled place or food photos');
  assert.equal(Object.keys(s).filter((k) => !k.startsWith('cities/')).length, 0, 'no place or food sources left');
  assert.equal(s['cities/antalya'].t, 'wikimedia'); // city cover photos stay
});

test('guncelleme-004.sql: one file under 150 lines, idempotent, never deletes data, admin-only writes', () => {
  const sql = readFileSync(new URL('../supabase/guncelleme-004.sql', import.meta.url), 'utf8');
  assert.ok(sql.split('\n').length <= 150);
  assert.ok(!/drop\s+table|truncate|delete\s+from|alter\s+table[^;]*drop\s+column/i.test(sql));
  for (const t of ['icerik_fotograflari', 'icerik_ogeleri']) {
    assert.match(sql, new RegExp(`create table if not exists public\\.${t}`));
    assert.match(sql, new RegExp(`alter table public\\.${t} enable row level security`));
  }
  assert.equal((sql.match(/for insert with check \(public\.ben_admin\(\)\)/g) || []).length, 2);
  assert.equal((sql.match(/for delete using \(public\.ben_admin\(\)\)/g) || []).length, 2);
  assert.equal((sql.match(/for select using \(yayin or public\.ben_admin\(\)\)/g) || []).length, 2);
  for (const m of sql.matchAll(/create policy (\w+) on (public\.\w+)/g)) assert.ok(sql.includes(`drop policy if exists ${m[1]} on ${m[2]}`), `${m[1]} not re-runnable`);
  assert.deepEqual(readdirSync(new URL('../supabase/', import.meta.url)).filter((f) => /004/.test(f)), ['guncelleme-004.sql']);
});
