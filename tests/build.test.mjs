import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { build } from '../scripts/build.mjs';

test('build stamps the service worker and precaches core files', () => {
  const { count } = build();
  assert.ok(count > 20);
  const sw = readFileSync(new URL('../dist/sw.js', import.meta.url), 'utf8');
  assert.ok(!sw.includes('__VERSION__') && !sw.includes('__ASSETS__'));
  for (const f of ['index.html', 'js/app.js', 'css/app.css', 'i18n/tr.json', 'data/antalya/places.json', 'vendor/leaflet/leaflet.js']) {
    assert.ok(sw.includes(`"${f}"`), `${f} not precached`);
  }
  assert.ok(existsSync(new URL('../dist/.nojekyll', import.meta.url)));
});

test('index.html references only existing local files', () => {
  const html = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
  for (const [, ref] of html.matchAll(/(?:href|src)="([^"#:]+\.[a-z0-9]+)"/g)) {
    assert.ok(existsSync(new URL(`../public/${ref}`, import.meta.url)), `missing ${ref}`);
  }
});

test('new-language files are not precached (loaded when selected)', () => {
  const sw = readFileSync(new URL('../dist/sw.js', import.meta.url), 'utf8');
  for (const l of ['pl', 'uk', 'ar', 'nl']) {
    assert.ok(!sw.includes(`"i18n/${l}.json"`) && !sw.includes(`"data/menu/${l}.json"`), `${l} files should not be precached`);
  }
  assert.ok(sw.includes('"i18n/en.json"'));
});
