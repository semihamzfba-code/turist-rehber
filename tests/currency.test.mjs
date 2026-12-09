import { test } from 'node:test';
import assert from 'node:assert/strict';
import { convert, parseRates, loadSaved, save, tipTotals, fetchRates, CURRENCIES } from '../public/js/lib/currency.js';

// Test-only numbers; they are not real exchange rates.
const api = { result: 'success', base_code: 'EUR', time_last_update_unix: 1_700_000_000, rates: { EUR: 1, TRY: 10, USD: 2, GBP: 0.5, RUB: 100, JPY: 3 } };

test('convert goes via the base currency', () => {
  const { rates } = parseRates(api);
  assert.equal(convert(10, 'EUR', 'TRY', rates), 100);
  assert.equal(convert(100, 'TRY', 'USD', rates), 20);
  assert.equal(convert(5, 'GBP', 'GBP', rates), 5);
  assert.equal(convert(1, 'XXX', 'TRY', rates), null);
  assert.equal(convert(NaN, 'EUR', 'TRY', rates), null);
});

test('parseRates keeps only supported currencies and rejects bad payloads', () => {
  const p = parseRates(api);
  assert.deepEqual(Object.keys(p.rates).sort(), [...CURRENCIES].sort());
  assert.equal(p.updated, new Date(1_700_000_000_000).toISOString());
  assert.equal(parseRates({ ...api, result: 'error' }), null);
  assert.equal(parseRates({ ...api, rates: { EUR: 1, TRY: 10 } }), null);
  assert.equal(parseRates({ ...api, rates: { ...api.rates, TRY: 0 } }), null);
  assert.equal(parseRates(null), null);
});

test('saved rates round-trip through storage', () => {
  const mem = new Map();
  const storage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  assert.equal(loadSaved(storage), null);
  const p = parseRates(api);
  save(p, storage);
  assert.deepEqual(loadSaved(storage).rates, p.rates);
  mem.set('rates.v1', '{broken');
  assert.equal(loadSaved(storage), null);
});

test('fetchRates returns null on network failure or bad status', async () => {
  assert.equal(await fetchRates(async () => { throw new Error('offline'); }), null);
  assert.equal(await fetchRates(async () => ({ ok: false })), null);
  const ok = await fetchRates(async () => ({ ok: true, json: async () => api }));
  assert.equal(ok.rates.TRY, 10);
});

test('tipTotals', () => {
  const r = tipTotals(200, 10, 4);
  assert.equal(r.tip, 20);
  assert.equal(r.total, 220);
  assert.equal(r.perPerson, 55);
  assert.equal(tipTotals(100, 0, 0).perPerson, 100);
});
