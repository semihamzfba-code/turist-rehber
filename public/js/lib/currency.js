// Currency helpers. Rates are stored per 1 unit of a base currency: { EUR: 1, TRY: 40.1, ... }.
export const CURRENCIES = ['TRY', 'EUR', 'USD', 'GBP', 'RUB'];
export const RATES_URL = 'https://open.er-api.com/v6/latest/EUR';
const KEY = 'rates.v1';

export function convert(amount, from, to, rates) {
  if (!rates || !(from in rates) || !(to in rates) || !Number.isFinite(amount)) return null;
  return (amount / rates[from]) * rates[to];
}

/** Validate an API response and keep only the supported currencies. Returns null if unusable. */
export function parseRates(json) {
  if (!json || json.result !== 'success' || !json.rates || json.base_code !== 'EUR') return null;
  const rates = {};
  for (const c of CURRENCIES) {
    const v = json.rates[c];
    if (typeof v !== 'number' || !(v > 0)) return null;
    rates[c] = v;
  }
  const ms = Number(json.time_last_update_unix) * 1000;
  return { base: 'EUR', rates, updated: Number.isFinite(ms) && ms > 0 ? new Date(ms).toISOString() : null, saved: new Date().toISOString() };
}

export function loadSaved(storage = globalThis.localStorage) {
  try {
    const v = JSON.parse(storage.getItem(KEY));
    return v && v.rates && CURRENCIES.every((c) => v.rates[c] > 0) ? v : null;
  } catch { return null; }
}

export function save(entry, storage = globalThis.localStorage) {
  try { storage.setItem(KEY, JSON.stringify(entry)); } catch { /* storage may be blocked */ }
}

export async function fetchRates(fetchFn = fetch, timeoutMs = 7000) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const res = await fetchFn(RATES_URL, { signal: ctl.signal, cache: 'no-store' });
    if (!res.ok) return null;
    return parseRates(await res.json());
  } catch { return null; } finally { clearTimeout(timer); }
}

export function formatMoney(n, lang, cur) {
  try { return new Intl.NumberFormat(lang, { style: 'currency', currency: cur, maximumFractionDigits: 2 }).format(n); } catch { return `${n.toFixed(2)} ${cur}`; }
}

export function tipTotals(bill, percent, people) {
  const tip = bill * (percent / 100);
  const total = bill + tip;
  const n = Math.max(1, Math.floor(people) || 1);
  return { tip, total, perPerson: total / n };
}
