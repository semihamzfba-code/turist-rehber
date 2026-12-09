// Checks the Google Play listing files: required files per language, Play length limits, screenshot count and size.
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LIMITS = { title: 30, short: 80, full: 4000, keywords: 200 };
const LANGS = ['en', 'de', 'ru', 'tr', 'pl', 'uk', 'ar', 'nl'];
// New languages ship texts only; Play falls back to the default-language graphics and screenshots.
const GRAPHIC_LANGS = ['en', 'de', 'ru', 'tr'];

export function checkStore(dir = path.join(root, 'store')) {
  const errors = [];
  for (const l of LANGS) {
    for (const [f, max] of Object.entries(LIMITS)) {
      const p = path.join(dir, l, `${f}.txt`);
      if (!existsSync(p)) { errors.push(`store/${l}/${f}.txt missing`); continue; }
      const text = readFileSync(p, 'utf8').trim();
      if (!text) errors.push(`store/${l}/${f}.txt empty`);
      if ([...text].length > max) errors.push(`store/${l}/${f}.txt is ${[...text].length} chars (limit ${max})`);
    }
    if (!GRAPHIC_LANGS.includes(l)) continue;
    const shots = path.join(dir, l, 'screenshots');
    const files = existsSync(shots) ? readdirSync(shots).filter((x) => x.endsWith('.png')) : [];
    if (files.length < 4 || files.length > 8) errors.push(`store/${l}/screenshots: need 4-8 PNG files, found ${files.length}`);
    for (const f of [...files.map((x) => path.join(shots, x)), path.join(dir, l, 'feature-graphic.png')]) {
      if (!existsSync(f)) { errors.push(`${path.relative(root, f)} missing`); continue; }
      const b = readFileSync(f);
      const w = b.readUInt32BE(16); const h = b.readUInt32BE(20);
      const isFeature = f.endsWith('feature-graphic.png');
      if (isFeature ? (w !== 1024 || h !== 500) : (Math.min(w, h) < 320 || Math.max(w, h) > 3840 || Math.max(w, h) / Math.min(w, h) > 2)) errors.push(`${path.relative(root, f)}: bad size ${w}x${h}`);
      if (b.length > 8 * 1024 * 1024) errors.push(`${path.relative(root, f)}: larger than 8 MB`);
    }
  }
  for (const f of ['README.md', 'veri-guvenligi.md', 'kapali-test-davet.md']) if (!existsSync(path.join(dir, f))) errors.push(`store/${f} missing`);
  return errors;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const errors = checkStore();
  if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
  console.log('store OK');
}
