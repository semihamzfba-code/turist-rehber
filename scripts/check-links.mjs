// Broken link / missing image / PWA scan on the built site. Usage: node scripts/check-links.mjs [dir]
// - every internal "#/route" link on every screen (all languages, all cities) must open a real screen
// - every <img> must load; every file named in index.html, the manifest and the data must exist
// - external links must be https, and target=_blank links must carry rel=noopener
// LINK_LANGS=en limits the crawl to one language (CI); the full run covers all four.
// - installability: manifest fields, 192/512/maskable icons, start_url inside scope, service worker controls the page
import { createRequire } from 'node:module';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { serve } from './serve.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const dir = process.argv[2] || 'dist';
const problems = [];
const read = (f) => JSON.parse(readFileSync(path.join(dir, f), 'utf8'));

// --- static: manifest and index.html
const manifest = read('manifest.webmanifest');
for (const k of ['name', 'short_name', 'start_url', 'scope', 'display', 'theme_color', 'background_color']) if (!manifest[k]) problems.push(`manifest: missing ${k}`);
if (manifest.display !== 'standalone') problems.push('manifest: display should be standalone');
const sizes = new Set(manifest.icons.map((i) => `${i.sizes}/${i.purpose}`));
for (const need of ['192x192/any', '512x512/any', '512x512/maskable']) if (!sizes.has(need)) problems.push(`manifest: missing icon ${need}`);
for (const i of manifest.icons) if (!existsSync(path.join(dir, i.src))) problems.push(`manifest: icon file missing ${i.src}`);
const html = readFileSync(path.join(dir, 'index.html'), 'utf8');
for (const m of html.matchAll(/(?:href|src)="((?!https?:|#|data:)[^"]+)"/g)) if (!existsSync(path.join(dir, m[1].split('?')[0]))) problems.push(`index.html: missing file ${m[1]}`);
if (!/<meta name="viewport"/.test(html) || !/<meta name="theme-color"/.test(html)) problems.push('index.html: viewport/theme-color meta missing');
if (!existsSync(path.join(dir, 'sw.js'))) problems.push('sw.js missing');

const server = await serve(dir, 0);
const base = `http://localhost:${server.address().port}/`;
const browser = await chromium.launch();
const cities = read('data/cities.json').cities;
const ok = new Set(); // internal links already verified (per language-independent route)
const external = new Map();
let screens = 0;
let links = 0;
let images = 0;

const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, serviceWorkers: 'block' });
await ctx.route(/tile\.openstreetmap\.org/, (r) => r.abort());
const page = await ctx.newPage();
const broken = [];
page.on('response', (r) => { if (r.status() >= 400 && r.url().startsWith(base)) broken.push(`${r.status()} ${r.url().replace(base, '')}`); });

async function screen(hash, where) {
  await page.goto(`${base}${hash}`);
  await page.waitForSelector('main h1', { timeout: 6000 }).catch(() => problems.push(`${where}: no h1`));
  // lazy photos below the fold only load when scrolled to: load them all before checking
  await page.evaluate(() => { document.querySelectorAll('img[loading=lazy]').forEach((i) => { i.loading = 'eager'; }); });
  await page.waitForFunction(() => [...document.images].every((i) => i.complete), null, { timeout: 4000 }).catch(() => {});
  await page.waitForTimeout(120);
  screens++;
  return page.evaluate(() => ({
    h1: document.querySelector('main h1')?.textContent || '',
    hrefs: [...document.querySelectorAll('a[href]')].map((a) => ({ href: a.getAttribute('href'), blank: a.target === '_blank', rel: a.rel })),
    imgs: [...document.querySelectorAll('img')].filter((i) => !i.closest('.leaflet-container')).map((i) => ({ src: i.currentSrc || i.src, ok: i.complete && i.naturalWidth > 0 })),
  }));
}

const NOT_FOUND = { en: 'not found', de: 'nicht gefunden', ru: 'не найден', tr: 'bulunamadı' };
const LANGS = (process.env.LINK_LANGS || 'en,de,ru,tr').split(',');
for (const lang of LANGS) {
  for (const c of cities) {
    await ctx.addInitScript(([l, id]) => { try { localStorage.setItem('lang', l); localStorage.setItem('city', id); } catch {} }, [lang, c.id]);
    const queue = ['#/', '#/places', '#/routes', '#/more', '#/map', '#/search', '#/settings'];
    const seen = new Set(queue);
    while (queue.length) {
      const hash = queue.shift();
      const where = `${lang}/${c.id} ${hash}`;
      const r = await screen(hash, where);
      for (const i of r.imgs) { images++; if (!i.ok) problems.push(`${where}: image failed ${i.src}`); }
      for (const a of r.hrefs) {
        links++;
        if (/^https?:/.test(a.href)) {
          if (!a.href.startsWith('https:')) problems.push(`${where}: non-https link ${a.href}`);
          if (a.blank && !/noopener/.test(a.rel)) problems.push(`${where}: target=_blank without rel=noopener ${a.href}`);
          external.set(a.href.split('?')[0], where);
        } else if (a.href.startsWith('#/') && !seen.has(a.href) && !a.href.startsWith('#/map?')) {
          seen.add(a.href);
          // follow place and route pages and the practical sections, once per language and city
          if (/^#\/(place|route|practical|food|season|culture|safety|transport|emergency|tips|currency|phrases|nearby|mine|premium|add-business|privacy|terms|contact)/.test(a.href)) queue.push(a.href);
        }
      }
      if (hash.startsWith('#/place/') || hash.startsWith('#/route/')) {
        if (r.h1.toLowerCase().includes(NOT_FOUND[lang])) problems.push(`${where}: opens "not found"`);
      }
    }
  }
  ctx.clearCookies?.();
}
// Server errors (4xx/5xx) for any local file requested while browsing
for (const b of new Set(broken)) problems.push(`HTTP error: ${b}`);

// --- installability: the service worker takes control after the first load
const sw = await browser.newContext({ serviceWorkers: 'allow' });
const p2 = await sw.newPage();
await p2.goto(base);
await p2.evaluate(() => navigator.serviceWorker.ready);
await p2.reload();
if (!(await p2.evaluate(() => !!navigator.serviceWorker.controller))) problems.push('installability: service worker does not control the page');
await sw.close();
await browser.close();
server.close();

// External link list (checked by hand; the build must not depend on the network)
const hosts = [...new Set([...external.keys()].map((u) => new URL(u).host))].sort();
console.log(`external hosts linked: ${hosts.join(', ') || '(none)'}`);
if (problems.length) { console.error([...new Set(problems)].slice(0, 80).join('\n')); process.exit(1); }
console.log(`links OK (${screens} screens, ${links} links, ${images} images, ${external.size} external URLs)`);
