// Writes the app name from public/js/config.js (BRAND) into every file that must carry it.
// Usage: node scripts/apply-brand.mjs          rewrite the files
//        node scripts/apply-brand.mjs --check  exit 1 if any file differs from BRAND (used by npm test)
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { BRAND } = await import(pathToFileURL(path.join(root, 'public/js/config.js')).href);
const LANGS = ['en', 'de', 'ru', 'tr'];
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

const edits = []; // [relative path, function(text) -> text]
for (const l of LANGS) edits.push([`public/i18n/${l}.json`, (t) => { const d = JSON.parse(t); d['app.name'] = BRAND.name; return JSON.stringify(d, null, 2) + '\n'; }]);
edits.push(['public/index.html', (t) => t
  .replace(/<title>[^<]*<\/title>/, `<title>${esc(BRAND.name)}</title>`)
  .replace(/(<a class="brand"[^>]*aria-label=")[^"]*(")/, `$1${esc(BRAND.name)}$2`)
  .replace(/(<span data-i18n="app\.name">)[^<]*(<\/span>)/, `$1${esc(BRAND.name)}$2`)]);
edits.push(['public/manifest.webmanifest', (t) => { const d = JSON.parse(t); d.name = BRAND.name; d.short_name = BRAND.short; return JSON.stringify(d, null, 2) + '\n'; }]);
edits.push(['capacitor.config.json', (t) => { const d = JSON.parse(t); d.appName = BRAND.name; return JSON.stringify(d, null, 2) + '\n'; }]);
edits.push(['android/app/src/main/res/values/strings.xml', (t) => t
  .replace(/(<string name="app_name">)[^<]*(<\/string>)/, `$1${esc(BRAND.name)}$2`)
  .replace(/(<string name="title_activity_main">)[^<]*(<\/string>)/, `$1${esc(BRAND.name)}$2`)]);
edits.push(['ios/App/App/Info.plist', (t) => t.replace(/(<key>CFBundleDisplayName<\/key>\s*<string>)[^<]*(<\/string>)/, `$1${esc(BRAND.name)}$2`)]);
for (const l of LANGS) edits.push([`store/${l}/title.txt`, () => BRAND.name + '\n']);

const drift = [];
for (const [rel, fn] of edits) {
  const f = path.join(root, rel);
  if (!existsSync(f)) continue;
  const before = readFileSync(f, 'utf8');
  const after = fn(before);
  if (before !== after) { drift.push(rel); if (!process.argv.includes('--check')) writeFileSync(f, after); }
}
if (process.argv.includes('--check')) {
  if ([...BRAND.name].length > 30) drift.push('BRAND.name is longer than the 30 characters the stores allow');
  if (drift.length) { console.error(`brand drift (run "npm run brand"):\n${drift.join('\n')}`); process.exit(1); }
  console.log(`brand OK ("${BRAND.name}")`);
} else {
  console.log(drift.length ? `updated: ${drift.join(', ')}` : 'already up to date');
}
