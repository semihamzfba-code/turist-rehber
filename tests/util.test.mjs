import { test } from 'node:test';
import assert from 'node:assert/strict';
import { esc, loc, pickLang, formatDuration, osmLink } from '../public/js/util.js';
import { parseHash } from '../public/js/router.js';

test('esc escapes HTML', () => assert.equal(esc('<a href="x">&\'</a>'), '&lt;a href=&quot;x&quot;&gt;&amp;&#39;&lt;/a&gt;'));
test('loc falls back to English', () => {
  assert.equal(loc({ en: 'a', de: 'b' }, 'de'), 'b');
  assert.equal(loc({ en: 'a' }, 'ru'), 'a');
  assert.equal(loc(undefined, 'en'), '');
});
test('pickLang prefers saved, then browser, then English', () => {
  assert.equal(pickLang('tr', ['de']), 'tr');
  assert.equal(pickLang(null, ['xx-YY', 'ru-RU']), 'ru');
  assert.equal(pickLang(null, ['fr']), 'en');
  assert.equal(pickLang('zz', []), 'en');
});
test('formatDuration', () => {
  assert.equal(formatDuration([2, 4], 'h', 'en'), '2–4 h');
  assert.equal(formatDuration([1.5, 3], 'Std.', 'de'), '1,5–3 Std.');
  assert.equal(formatDuration([1, 1], 'h', 'en'), '1 h');
});
test('osmLink', () => assert.match(osmLink([36.88, 30.7]), /mlat=36\.88&mlon=30\.7#map=16\/36\.88\/30\.7$/));
test('parseHash', () => {
  assert.deepEqual(parseHash(''), { name: 'home', params: [] });
  assert.deepEqual(parseHash('#/place/kaleici'), { name: 'place', params: ['kaleici'] });
  assert.deepEqual(parseHash('#/map?place=perge'), { name: 'map', params: [] });
});
