// Menu reading helpers: match recognised Turkish text against our own dish and word dictionary (public/data/menu/*.json).
// Pure functions (unit-tested). No network, no photos leave the device.

/** Turkish-aware lower-casing and ASCII folding, so "Işık", "ışık" and "isik" are the same word. */
export function norm(s) {
  let x = String(s ?? '').replace(/İ/g, 'i').replace(/I/g, 'ı').toLowerCase();
  const map = { ı: 'i', ş: 's', ğ: 'g', ç: 'c', ö: 'o', ü: 'u', â: 'a', î: 'i', û: 'u' };
  x = x.replace(/[ışğçöüâîû]/g, (c) => map[c]);
  return x.replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
}

export function lev(a, b, max = 2) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let best = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (cur[j] < best) best = cur[j];
    }
    if (best > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}
const tolerance = (len) => (len >= 9 ? 2 : len >= 5 ? 1 : 0);

export function buildIndex(core) {
  const dish = new Map(); const word = new Map(); const dishList = []; const wordList = [];
  for (const d of core.dishes) for (const k of d.k) { dish.set(k, d); dishList.push([k, d]); }
  for (const w of core.words) for (const k of w.k) { word.set(k, w); wordList.push([k, w]); }
  return { dish, word, dishList, wordList, byId: new Map(core.words.map((w) => [w.id, w])) };
}

function find(phrase, exact, list, nTokens) {
  if (exact.has(phrase)) return { hit: exact.get(phrase), fuzzy: false };
  const tol = tolerance(phrase.length);
  if (!tol) return null;
  let best = null; let bd = tol + 1;
  for (const [k, v] of list) {
    if (k.split(' ').length !== nTokens) continue;
    const d = lev(phrase, k, tol);
    if (d < bd) { bd = d; best = v; }
  }
  return best ? { hit: best, fuzzy: true } : null;
}

const isNoise = (tok) => /\d/.test(tok) || tok === 'tl' || tok === 'try' || tok.length < 3;

/** Analyse recognised text. Returns one entry per non-empty line: { line, items:[{type:'dish'|'word', ref, text, fuzzy}], unknown:[...] } */
export function analyze(text, idx) {
  const out = [];
  for (const raw of String(text || '').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const tokens = norm(line).split(' ').filter(Boolean);
    const items = []; const unknown = [];
    let i = 0;
    while (i < tokens.length) {
      let done = false;
      for (let n = Math.min(4, tokens.length - i); n >= 1 && !done; n--) {
        const phrase = tokens.slice(i, i + n).join(' ');
        if (n === 1 && isNoise(tokens[i])) continue;
        const d = find(phrase, idx.dish, idx.dishList, n);
        if (d) { items.push({ type: 'dish', ref: d.hit, text: phrase, fuzzy: d.fuzzy }); i += n; done = true; break; }
        if (n <= 2) {
          const w = find(phrase, idx.word, idx.wordList, n);
          if (w) { items.push({ type: 'word', ref: w.hit, text: phrase, fuzzy: w.fuzzy }); i += n; done = true; break; }
        }
      }
      if (!done) { if (!isNoise(tokens[i])) unknown.push(tokens[i]); i++; }
    }
    out.push({ line, items, unknown });
  }
  return out;
}

/** Manual search: dishes and words whose forms start with / contain the query (after folding). */
export function search(query, idx, limit = 12) {
  const q = norm(query);
  if (q.length < 2) return [];
  const res = []; const seen = new Set();
  const push = (type, ref) => { const key = type + ref.id; if (!seen.has(key)) { seen.add(key); res.push({ type, ref }); } };
  for (const [k, d] of idx.dishList) if (k.startsWith(q)) push('dish', d);
  for (const [k, w] of idx.wordList) if (k.startsWith(q)) push('word', w);
  for (const [k, d] of idx.dishList) if (k.includes(q)) push('dish', d);
  for (const [k, w] of idx.wordList) if (k.includes(q)) push('word', w);
  if (!res.length) { const a = analyze(query, idx)[0]; for (const it of a?.items || []) push(it.type, it.ref); }
  return res.slice(0, limit);
}
