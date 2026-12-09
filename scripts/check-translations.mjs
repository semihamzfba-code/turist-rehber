// Translation scan beyond key parity: every localized data object ({en,de,ru,tr}) must have four
// non-empty strings, long texts must not be left in English, and every literal t('key') or
// data-i18n="key" used in the code must exist in the UI dictionaries. Exits 1 on any problem.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LANGS = ['en', 'de', 'ru', 'tr'];
const walk = (d) => readdirSync(d).flatMap((f) => { const p = path.join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });

export function checkTranslations(base = root) {
  const errors = [];
  const isLoc = (o) => o && typeof o === 'object' && !Array.isArray(o) && LANGS.every((l) => l in o) && Object.keys(o).length === 4;
  const scan = (v, where) => {
    if (Array.isArray(v)) return v.forEach((x, i) => scan(x, `${where}[${i}]`));
    if (!v || typeof v !== 'object') return;
    if (isLoc(v)) {
      for (const l of LANGS) if (typeof v[l] !== 'string' || !v[l].trim()) errors.push(`${where}: empty ${l}`);
      for (const l of ['de', 'ru', 'tr']) {
        // A long sentence identical to the English one was almost certainly never translated.
        if (v[l] === v.en && v.en.length >= 40 && /\s/.test(v.en)) errors.push(`${where}: ${l} identical to English: "${v.en.slice(0, 40)}…"`);
      }
      return;
    }
    for (const [k, x] of Object.entries(v)) scan(x, `${where}.${k}`);
  };
  const dataDir = path.join(base, 'public/data');
  for (const f of walk(dataDir).filter((p) => p.endsWith('.json'))) scan(JSON.parse(readFileSync(f, 'utf8')), path.relative(dataDir, f));

  const dict = JSON.parse(readFileSync(path.join(base, 'public/i18n/en.json'), 'utf8'));
  const keys = new Set(Object.keys(dict));
  const used = new Map();
  const add = (k, f) => { if (!used.has(k)) used.set(k, f); };
  const jsFiles = walk(path.join(base, 'public/js')).filter((p) => p.endsWith('.js'));
  for (const f of [...jsFiles, path.join(base, 'public/index.html')]) {
    const s = readFileSync(f, 'utf8');
    const rel = path.relative(base, f);
    for (const m of s.matchAll(/\bt\(\s*'([a-z0-9_.]+)'/g)) add(m[1], rel);
    for (const m of s.matchAll(/data-i18n(?:-aria|-title|-placeholder)?="([a-z0-9_.]+)"/g)) add(m[1], rel);
  }
  for (const [k, f] of used) {
    // `t('category.' + id)` builds the key at run time: for those, at least one key with the prefix must exist.
    if (k.endsWith('.')) { if (![...keys].some((x) => x.startsWith(k))) errors.push(`${f}: no i18n keys start with "${k}"`); }
    else if (!keys.has(k)) errors.push(`${f}: i18n key "${k}" is not defined in en.json`);
  }
  return errors;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const errors = checkTranslations();
  if (errors.length) { console.error(errors.slice(0, 60).join('\n') + (errors.length > 60 ? `\n… ${errors.length - 60} more` : '')); process.exit(1); }
  console.log('translations OK');
}
