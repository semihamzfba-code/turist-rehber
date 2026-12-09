import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeIcs, rangeFor, inRange } from '../public/js/lib/ics.js';

const now = new Date(Date.UTC(2026, 11, 9, 10, 0, 0));
test('all-day ics ends the day after the last day', () => {
  const s = makeIcs({ id: 'x1', ad: 'Pazar, yerel', baslangic: '2026-12-30', bitis: '2026-12-31', saat: null }, 'Açıklama; test', now);
  assert.match(s, /DTSTART;VALUE=DATE:20261230/); assert.match(s, /DTEND;VALUE=DATE:20270101/);
  assert.match(s, /SUMMARY:Pazar\\, yerel/); assert.match(s, /DESCRIPTION:Açıklama\; test/); assert.ok(s.endsWith('\r\n'));
});
test('timed ics, 2h default, crossing midnight', () => {
  const s = makeIcs({ id: 'x2', ad: 'Konser', baslangic: '2026-12-31', bitis: '2026-12-31', saat: '23:00', lat: 36.9, lng: 30.7 }, '', now);
  assert.match(s, /DTSTART:20261231T230000/); assert.match(s, /DTEND:20270101T010000/); assert.match(s, /GEO:36.9;30.7/);
});
test('long lines are folded to 75 chars', () => {
  const s = makeIcs({ id: 'x3', ad: 'A'.repeat(200), baslangic: '2026-12-31', bitis: '2026-12-31' }, '', now);
  assert.ok(s.split('\r\n').every((l) => l.length <= 75));
});
test('ranges and past events', () => {
  const today = new Date(2026, 11, 9);
  assert.deepEqual(rangeFor('today', today), ['2026-12-09', '2026-12-09']);
  assert.deepEqual(rangeFor('week', today), ['2026-12-09', '2026-12-15']);
  assert.deepEqual(rangeFor('month', today), ['2026-12-09', '2026-12-31']);
  const r = rangeFor('week', today);
  assert.ok(inRange({ baslangic: '2026-12-10', bitis: '2026-12-10' }, r, '2026-12-09'));
  assert.ok(inRange({ baslangic: '2026-12-01', bitis: '2026-12-20' }, r, '2026-12-09'), 'running event overlaps');
  assert.ok(!inRange({ baslangic: '2026-12-01', bitis: '2026-12-08' }, r, '2026-12-09'), 'past event hidden');
  assert.ok(!inRange({ baslangic: '2026-12-20', bitis: '2026-12-21' }, r, '2026-12-09'), 'later event not in week');
});
