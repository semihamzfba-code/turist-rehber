// Places and routes have no bundled photos: every screen shows the neutral "Photo coming soon" card (never a broken image),
// at 360 px in 4 languages. An uploaded photo replaces it; a route without its own photo uses its first stop's photo.
// Mock Supabase, no network. Usage: node scripts/check-places.mjs [dir]
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { serve } from './serve.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const dir = process.argv[2] || 'public';
const server = await serve(dir, 0);
const base = `http://localhost:${server.address().port}/`;
const browser = await chromium.launch();
const problems = [];
const ok = (c, m) => { if (!c) problems.push(m); };
const SOON = { en: 'Photo coming soon', de: 'Foto folgt bald', ru: 'Фото скоро появится', tr: 'Fotoğraf yakında' };
const ADIR = path.join(dir, 'data', 'antalya');
const places = JSON.parse(fs.readFileSync(path.join(ADIR, 'places.json'), 'utf8'));
const routes = JSON.parse(fs.readFileSync(path.join(ADIR, 'routes.json'), 'utf8'));
const firstStop = (r) => (r.stops?.[0]?.place ?? r.stops?.[0]?.id ?? r.stops?.[0]);
let rows = [];
const mock = async (ctx) => {
  await ctx.route('**/*.supabase.co/**', (r) => {
    const u = new URL(r.request().url()); const json = (b) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(b) });
    if (u.pathname.endsWith('/rpc/ben_admin')) return json(false);
    if (/\/rest\/v1\/icerik_fotograflari/.test(u.pathname)) return json(rows);
    return json([]);
  });
  await ctx.route('**/tile.openstreetmap.org/**', (r) => r.abort());
  await ctx.route('http://localhost/**', (r) => r.fulfill({ status: 200, contentType: 'image/png', body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64') }));
};
const noOverflow = async (p, l) => ok(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), `${l}: horizontal overflow at 360px`);
async function visit(ctx, hash, sel, errs) {
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errs.push(m.text()); });
  await p.addInitScript(() => localStorage.setItem('city', 'antalya'));
  await p.goto(base + hash); await p.waitForSelector(sel); await p.waitForTimeout(400);
  return p;
}
const clean = async (p, label, { min = 1 } = {}) => {
  const n = await p.locator('.ph.soon').count();
  ok(n >= min, `${label}: expected placeholder cards, found ${n}`);
  ok(await p.locator(".ph.soon img").count() === 0 && await p.locator("main img[src*=\"img/places\"]").count() === 0, `${label}: no place image may be requested`);
  await noOverflow(p, label);
};

for (const loc of ['en', 'de', 'ru', 'tr']) {
  rows = [];
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, locale: loc }); await mock(ctx);
  const errs = []; const L = (s) => `${loc}: ${s}`;
  let p = await visit(ctx, '#/places', '.pcard', errs); await clean(p, L('places list'), { min: 10 });
  ok((await p.locator('.pcard .soon-t').first().textContent()).trim() === SOON[loc], L('placeholder text in list')); await p.close();
  p = await visit(ctx, `#/place/${places[0].id}`, '.gallery .g-fig', errs); await clean(p, L('place detail')); ok(await p.locator('.gallery img').count() === 0, L('detail gallery has no img')); await p.close();
  p = await visit(ctx, '#/routes', '.rcard, .pcard, .card', errs); await clean(p, L('routes list')); await p.close();
  p = await visit(ctx, `#/route/${routes[0].id}`, 'h1', errs); await clean(p, L('route detail')); await p.close();
  p = await visit(ctx, '#/', '.pcard', errs); await clean(p, L('home'), { min: 2 });
  ok(await p.locator('.rcard .ph.soon, .routes .ph.soon, .ph.soon').count() >= 3, L('home has featured places + routes placeholders')); await p.close();
  p = await visit(ctx, '#/search?q=a', '.sres', errs); await clean(p, L('search')); await p.close();
  p = await visit(ctx, `#/map?place=${places.find((x) => x.coords).id}`, '.leaflet-popup', errs).catch(() => null);
  if (p) { ok(await p.locator('.leaflet-popup .ph.soon').count() === 1, L('map popup placeholder')); await noOverflow(p, L('map')); await p.close(); } else ok(false, L('map popup did not open'));
  ok(errs.length === 0, L(`console errors ${errs.slice(0, 2)}`));
  await ctx.close();
}

// uploaded photos replace the placeholder; route cover: own photo > first stop's photo > placeholder
{
  const r0 = routes[0]; const stop = firstStop(r0);
  const row = (o) => ({ id: `r${Math.random()}`, sehir: 'antalya', varsayilan: false, gizli: false, sira: 10, aciklama: { en: 'Up' }, kaynak_turu: 'kendi', izin: 'izinli', yayin: true, created_at: '2026-01-01', ...o });
  rows = [row({ tur: 'yer', oge_id: places[0].id, url: 'http://localhost/p.png', thumb: 'http://localhost/p.png' })];
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, locale: 'en' }); await mock(ctx); const errs = [];
  let p = await visit(ctx, `#/place/${places[0].id}`, '.gallery .g-fig', errs);
  ok(await p.locator('.gallery img').count() === 1 && await p.locator('.gallery .ph.soon').count() === 0, 'uploaded place photo replaces the placeholder'); await p.close();
  p = await visit(ctx, '#/places', '.pcard', errs);
  ok(await p.locator(`.pcard[href="#/place/${places[0].id}"] img`).count() === 1, 'uploaded photo shows in the place list'); await p.close();
  if (stop && places.some((x) => x.id === stop)) {
    rows = [row({ tur: 'yer', oge_id: stop, url: 'http://localhost/s.png', thumb: 'http://localhost/s.png' })];
    p = await visit(ctx, '#/routes', 'a[href^="#/route/"]', errs);
    ok(await p.locator(`a[href="#/route/${r0.id}"] img`).count() >= 1, 'route card uses the first stop photo'); await p.close();
    rows = [row({ tur: 'yer', oge_id: stop, url: 'http://localhost/s.png', thumb: 'http://localhost/s.png' }), row({ tur: 'rota', oge_id: `antalya-${r0.id}`, url: 'http://localhost/own.png', thumb: 'http://localhost/own.png' })];
    p = await visit(ctx, '#/routes', 'a[href^="#/route/"]', errs);
    ok((await p.locator(`a[href="#/route/${r0.id}"] img`).first().getAttribute('src')).includes('own.png'), 'route own photo wins over first stop'); await p.close();
  } else ok(false, `first stop of ${r0.id} not found: ${stop}`);
  ok(errs.length === 0, `upload checks: console errors ${errs.slice(0, 2)}`);
  await ctx.close();
}
await browser.close(); server.close();
if (problems.length) { console.error('places FAIL:\n- ' + problems.join('\n- ')); process.exit(1); }
console.log('places OK');
