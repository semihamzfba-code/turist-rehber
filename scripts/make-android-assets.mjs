// Dev-time only: renders the source images that @capacitor/assets turns into Android icons and splash screens.
// Usage: node scripts/make-android-assets.mjs && npx capacitor-assets generate --android
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const svg = readFileSync(path.join(root, 'public/icons/icon.svg'), 'utf8').replace('<svg ', '<svg width="100%" height="100%" ');
const out = (n) => path.join(root, 'assets', n);

const browser = await chromium.launch();
const page = await browser.newPage();
async function shot(file, size, html, transparent = false) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(html);
  await page.screenshot({ path: out(file), omitBackground: transparent });
}
const full = (size) => `<body style="margin:0;width:${size}px;height:${size}px">${svg}</body>`;
await shot('icon-only.png', 1024, full(1024));
await shot('icon-foreground.png', 1024, full(1024)); // full-bleed; the launcher mask crops the outer third
await shot('icon-background.png', 1024, '<body style="margin:0;background:#0b6e8a;width:1024px;height:1024px"></body>');
const splash = (bg) => `<body style="margin:0;background:${bg};width:2732px;height:2732px;display:grid;place-items:center"><div style="width:720px;height:720px;border-radius:160px;overflow:hidden">${svg}</div></body>`;
await shot('splash.png', 2732, splash('#0b6e8a'));
await shot('splash-dark.png', 2732, splash('#0a3c4c'));
await browser.close();
console.log('android source assets written');
