// Writes the app name from public/js/config.js (APP_NAME) into every static file that needs a literal copy.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { APP_NAME } from '../public/js/config.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const rw = (rel, fn) => { const p = path.join(root, rel); const a = readFileSync(p, 'utf8'); const b = fn(a); if (a !== b) { writeFileSync(p, b); console.log('updated', rel); } };

rw('public/index.html', (s) => s.replace(/<title>.*?<\/title>/, `<title>${APP_NAME}</title>`)
  .replace(/aria-label="[^"]*"><span class="brand-mark"/, `aria-label="${APP_NAME}"><span class="brand-mark"`)
  .replace(/(data-i18n="app.name">)[^<]*/, `$1${APP_NAME}`));
rw('public/manifest.webmanifest', (s) => { const m = JSON.parse(s); m.name = APP_NAME; m.description = 'Offline-capable pocket guide to Turkey (EN, DE, RU, TR).'; m.short_name = APP_NAME.length > 12 ? APP_NAME.split(' ').slice(0, 2).join(' ') : APP_NAME; return JSON.stringify(m, null, 2) + '\n'; });
rw('capacitor.config.json', (s) => { const m = JSON.parse(s); m.appName = APP_NAME; return JSON.stringify(m, null, 2) + '\n'; });
rw('android/app/src/main/res/values/strings.xml', (s) => s.replace(/(<string name="(?:app_name|title_activity_main)">)[^<]*/g, `$1${APP_NAME}`));
rw('ios/App/App/Info.plist', (s) => s.replace(/(<key>CFBundleDisplayName<\/key>\s*<string>)[^<]*/, `$1${APP_NAME}`));
for (const l of readdirSync(path.join(root, 'store')).filter((n) => /^[a-z]{2}$/.test(n))) writeFileSync(path.join(root, 'store', l, 'title.txt'), APP_NAME + '\n');
