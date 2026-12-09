// Copies public/ to dist/ and stamps the service worker with a content hash and precache list.
import { cpSync, rmSync, readFileSync, writeFileSync, readdirSync, statSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = path.join(root, 'public');
const out = path.join(root, 'dist');

function walk(dir, base = dir) {
  return readdirSync(dir).flatMap((n) => {
    const p = path.join(dir, n);
    return statSync(p).isDirectory() ? walk(p, base) : [path.relative(base, p).split(path.sep).join('/')];
  });
}

/** List of photos that exist, so the app never requests a missing image (no 404s in the console). */
export function writeImageManifest() {
  const out = {};
  for (const kind of ['places', 'food', 'cities']) {
    const d = path.join(src, 'img', kind);
    try { out[kind] = readdirSync(d).filter((f) => f.endsWith('.webp')).map((f) => f.slice(0, -5)).sort(); } catch { out[kind] = []; }
  }
  writeFileSync(path.join(src, 'img', 'manifest.json'), JSON.stringify(out));
  return out;
}

export function build() {
  writeImageManifest();
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  cpSync(src, out, { recursive: true });
  const files = walk(out).filter((f) => f !== 'sw.js').sort();
  // Large map archive is excluded from the precache; users can save it from the map screen.
  const precache = files.filter((f) => !f.endsWith('.pmtiles') && !f.startsWith('img/') && !f.startsWith('vendor/tesseract/') && !/^(i18n|data\/menu)\/(pl|uk|ar|nl)\.json$/.test(f)); // photos are cached when first viewed
  const hash = createHash('sha256');
  for (const f of files) { hash.update(f); hash.update(readFileSync(path.join(out, f))); }
  const version = hash.digest('hex').slice(0, 12);
  const assets = ['./', ...precache];
  const swPath = path.join(out, 'sw.js');
  const sw = readFileSync(swPath, 'utf8').replace('__VERSION__', version).replace('__ASSETS__', JSON.stringify(assets));
  writeFileSync(swPath, sw);
  writeFileSync(path.join(out, '.nojekyll'), '');
  return { version, count: assets.length };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { version, count } = build();
  console.log(`built dist/ (${count} precached files, version ${version})`);
}
