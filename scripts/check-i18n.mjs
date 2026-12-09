// Verifies that every UI translation file has exactly the same keys as en.json,
// with non-empty values and matching {placeholders}. Exits 1 on any problem.
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

export const LANGS = ['en', 'de', 'ru', 'tr', 'pl', 'uk', 'ar', 'nl'];
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export function checkI18n(dir = path.join(root, 'public/i18n')) {
  const errors = [];
  const load = (l) => JSON.parse(readFileSync(path.join(dir, `${l}.json`), 'utf8'));
  const base = load('en');
  const ph = (s) => (s.match(/\{[a-z_]+\}/g) || []).sort().join(',');
  for (const l of LANGS) {
    const t = load(l);
    for (const k of Object.keys(base)) {
      if (!(k in t)) errors.push(`${l}: missing key "${k}"`);
      else if (typeof t[k] !== 'string' || !t[k].trim()) errors.push(`${l}: empty value for "${k}"`);
      else if (ph(t[k]) !== ph(base[k])) errors.push(`${l}: placeholder mismatch in "${k}"`);
    }
    for (const k of Object.keys(t)) if (!(k in base)) errors.push(`${l}: extra key "${k}" not in en.json`);
  }
  const extra = readdirSync(dir).filter((f) => f.endsWith('.json') && !LANGS.includes(f.slice(0, -5)));
  for (const f of extra) errors.push(`unexpected language file ${f}`);
  return errors;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const errors = checkI18n();
  if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
  console.log(`i18n OK (${LANGS.join(', ')})`);
}
