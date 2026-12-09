// Dev-time only: renders Google Play screenshots (1080x1920) and the 1024x500 feature graphic for every language
// from the built app. Output is committed under store/<lang>/. Usage: npm run build && node scripts/make-store-assets.mjs
import { createRequire } from 'node:module';
import { readFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { serve } from './serve.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const server = await serve(path.join(root, 'dist'), 0);
const base = `http://localhost:${server.address().port}/`;
const browser = await chromium.launch();
const SHOTS = [['01-home', ''], ['02-place', 'place/perge'], ['03-route', 'route/old-town-walk'], ['04-map', 'map'], ['05-phrases', 'phrases']];
const TAG = { en: 'Offline pocket guide', de: 'Offline-Reiseführer für die Tasche', ru: 'Офлайн-путеводитель в кармане', tr: 'Cebinizde çevrimdışı rehber' };
const { BRAND } = await import(pathToFileURL(path.join(root, 'public/js/config.js')).href);
const TITLE = { en: BRAND.name, de: BRAND.name, ru: BRAND.name, tr: BRAND.name }; // one name in every language: change it in public/js/config.js
const svg = readFileSync(path.join(root, 'public/icons/icon.svg'), 'utf8').replace('<svg ', '<svg width="100%" height="100%" ');

for (const lang of ['en', 'de', 'ru', 'tr']) {
  const dir = path.join(root, 'store', lang);
  mkdirSync(path.join(dir, 'screenshots'), { recursive: true });
  const ctx = await browser.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 3, locale: lang, serviceWorkers: 'block' });
  await ctx.addInitScript((l) => { try { localStorage.setItem('lang', l); localStorage.setItem('prefs.v1', JSON.stringify({ theme: 'light', size: 'normal' })); } catch {} }, lang);
  await ctx.route(/tile\.openstreetmap\.org/, (r) => r.abort());
  const page = await ctx.newPage();
  for (const [name, hash] of SHOTS) {
    await page.goto(`${base}#/${hash}`);
    await page.waitForSelector('main h1');
    if (hash === 'map') await page.waitForSelector('#map canvas', { state: 'attached', timeout: 15000 });
    await page.waitForTimeout(hash === 'map' ? 2500 : 400);
    await page.evaluate(() => scrollTo(0, 0));
    await page.screenshot({ path: path.join(dir, 'screenshots', `${name}.png`) });
  }
  await ctx.close();
  const fg = await browser.newPage({ viewport: { width: 1024, height: 500 } });
  await fg.setContent(`<body style="margin:0;width:1024px;height:500px;background:linear-gradient(135deg,#0b6e8a,#2a9bb5);color:#fff;font-family:system-ui,'Noto Sans',sans-serif;display:flex;align-items:center;gap:48px;padding:0 80px;box-sizing:border-box">
    <div style="width:260px;height:260px;border-radius:56px;overflow:hidden;flex:none;box-shadow:0 8px 30px rgba(0,0,0,.25)">${svg}</div>
    <div><div style="font-size:78px;font-weight:800;line-height:1.05">${TITLE[lang]}</div><div style="font-size:40px;margin-top:18px;opacity:.95">${TAG[lang]}</div><div style="font-size:30px;margin-top:22px;opacity:.9">EN · DE · RU · TR</div></div></body>`);
  await fg.screenshot({ path: path.join(dir, 'feature-graphic.png') });
  await fg.close();
}
await browser.close();
server.close();
console.log('store assets written');
