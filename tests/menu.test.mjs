import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { norm, lev, buildIndex, analyze, search } from '../public/js/lib/menu.js';

const dir = new URL('../public/data/menu/', import.meta.url);
const core = JSON.parse(readFileSync(new URL('core.json', dir), 'utf8'));
const idx = buildIndex(core);

test('dictionary size and structure', () => {
  assert.ok(core.dishes.length >= 150, 'dishes ' + core.dishes.length);
  assert.ok(core.words.length >= 150, 'words ' + core.words.length);
  for (const d of core.dishes) for (const w of d.ing) assert.ok(idx.byId.has(w), `${d.id}: unknown ingredient ${w}`);
  for (const f of readdirSync(dir).filter((x) => x !== 'core.json')) {
    const t = JSON.parse(readFileSync(new URL(f, dir), 'utf8'));
    for (const w of core.words) assert.ok(t.words[w.id], `${f}: word ${w.id}`);
    for (const d of core.dishes) { assert.ok(t.kinds[d.kind], `${f}: kind ${d.kind}`); for (const a of d.al) assert.ok(t.allergens[a], `${f}: allergen ${a}`); }
  }
});
test('norm folds Turkish letters', () => {
  assert.equal(norm('İSKENDER Kebap'), 'iskender kebap');
  assert.equal(norm('Işık, ŞİŞ'), 'isik sis');
  assert.equal(lev('kofte', 'kofte'), 0);
  assert.equal(lev('kofte', 'kofta'), 1);
});
test('analyze: exact, accented and OCR-damaged names, prices ignored', () => {
  const r = analyze('Adana Kebap 250 TL\nMercimek çorbası\nIskender kebab 3OO\nBaklawa\nİçecek: ayran', idx);
  const names = r.map((x) => x.items.map((i) => i.ref.id));
  assert.ok(names[0].includes('adana-kebap'));
  assert.ok(names[1].includes('mercimek-corbasi'));
  assert.ok(names[2].includes('iskender'));
  assert.ok(names[3].includes('baklava'), 'fuzzy: ' + JSON.stringify(names[3]));
  assert.ok(names[4].includes('icecek') && names[4].includes('ayran-ic'));
});
test('analyze: unknown words listed, word-by-word fallback', () => {
  const r = analyze('Kuzu etli zeytinyağlı xyzfoo', idx)[0];
  assert.ok(r.items.some((i) => i.type === 'word' && i.ref.id === 'kuzu'));
  assert.ok(r.unknown.includes('xyzfoo'));
});
test('search finds by prefix and alias', () => {
  assert.ok(search('kunef', idx).some((x) => x.ref.id === 'kunefe'));
  assert.ok(search('lahm', idx).some((x) => x.ref.id === 'lahmacun'));
  assert.deepEqual(search('a', idx), []);
});
test('flags: alcohol never vegetarian, vegetarian dishes have no meat ingredient', () => {
  const meat = new Set('kuzu dana tavuk hindi kiyma ciger iskembe sucuk pastirma balik levrek cipura hamsi karides midye kalamar ahtapot et doner deniz-urunleri kofte'.split(' '));
  for (const d of core.dishes) { if (d.a) assert.equal(d.v, 0, d.id); if (d.v) assert.ok(!d.ing.some((i) => meat.has(i)), d.id); }
});
