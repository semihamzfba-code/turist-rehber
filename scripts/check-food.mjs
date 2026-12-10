// Food and drink screens at 360 px: every city, 5 languages. New foods have no bundled photo, so each card shows the neutral
// "Photo coming soon" placeholder (never a broken image); a photo uploaded in the admin panel replaces it; the admin list shows
// photo-less items first with a "Fotoğraf yok" badge, grouped by category. Mock Supabase, no network.
// Usage: node scripts/check-food.mjs [dir]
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
const view = { width: 360, height: 740 };
const SOON = { en: 'Photo coming soon', de: 'Foto folgt bald', ru: 'Фото скоро появится', tr: 'Fotoğraf yakında', ar: 'الصورة قريبا', pl: 'Zdjęcie wkrótce', uk: 'Фото незабаром', nl: 'Foto volgt binnenkort' };
const CITIES = JSON.parse(fs.readFileSync(path.join(dir, 'data', 'cities.json'), 'utf8')).cities.map((c) => c.id);
const foodOf = (c) => JSON.parse(fs.readFileSync(path.join(dir, 'data', c, 'food.json'), 'utf8'));
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mP8z8BQz0AEYBxVSF+FABJADveWkH6oAAAAAElFTkSuQmCC';
let photoRows = [];

async function mock(ctx, admin = false) {
  await ctx.route('**/*.supabase.co/**', (r) => {
    const u = new URL(r.request().url()); const json = (b) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(b) });
    if (u.pathname.endsWith('/rpc/ben_admin')) return json(admin);
    if (/\/rest\/v1\/icerik_fotograflari/.test(u.pathname)) return json(photoRows);
    return json([]);
  });
  await ctx.route('**/tile.openstreetmap.org/**', (r) => r.abort());
}
const open = async (ctx, hash, admin = false) => {
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errs.push(m.text()); });
  await p.addInitScript((a) => { if (a) localStorage.setItem('sb.session.v1', JSON.stringify({ access_token: 'a.b.c', refresh_token: 'r', expires_at: 4102444800, user: { id: 'u1', email: 'a@b.c' } })); }, admin);
  await p.goto(base + hash);
  return { p, errs };
};
const noOverflow = async (p, label) => ok(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), `${label}: horizontal overflow at 360px`);

for (const loc of ['en', 'de', 'ru', 'tr', 'ar']) {
  for (const city of CITIES) {
    const ctx = await browser.newContext({ viewport: view, locale: loc }); await mock(ctx);
    const p = await ctx.newPage(); const errs = [];
    p.on('pageerror', (e) => errs.push(e.message));
    p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errs.push(m.text()); });
    await p.addInitScript((c) => localStorage.setItem('city', c), city);
    await p.goto(base + '#/food'); await p.waitForSelector('.fcard'); await p.waitForTimeout(300);
    const data = foodOf(city); const label = `${loc}/${city}`;
    ok(await p.locator('.fcard').count() === data.length, `${label}: card count`);
    ok(await p.locator('.fcard .fph.soon').count() === data.length, `${label}: every card has the placeholder`);
    ok(await p.locator('.fcard img').count() === 0, `${label}: no image on food cards`);
    ok((await p.locator('.soon-t').first().textContent()).trim() === SOON[loc], `${label}: placeholder text`);
    ok(await p.locator('.fcard .badge.cat').count() === data.length, `${label}: category badge on every card`);
    ok(await p.locator('.fcard p strong').count() >= data.length, `${label}: summary line`);
    await noOverflow(p, `${label} food`);
    ok(errs.length === 0, `${label}: console errors ${errs.slice(0, 2)}`);
    await ctx.close();
  }
}
{ // a photo uploaded in the admin panel replaces the placeholder automatically
  photoRows = [{ id: 'p1', tur: 'yemek', oge_id: 'antalya-piyaz', sehir: 'antalya', varsayilan: false, url: PNG, thumb: PNG, sira: 10, aciklama: { en: 'Piyaz plate' }, kaynak_turu: 'kendi', izin: 'izinli', yayin: true }];
  const ctx = await browser.newContext({ viewport: view, locale: 'en' }); await mock(ctx);
  const p = await ctx.newPage(); await p.goto(base + '#/food'); await p.waitForSelector('.fcard'); await p.waitForTimeout(900);
  const n = foodOf('antalya').length;
  ok(await p.locator('.fcard .fph.soon').count() === n - 1, 'uploaded photo replaces the placeholder of that dish only');
  ok(await p.locator('.fcard img').count() === 1, 'the uploaded photo is shown');
  await ctx.close();
}
photoRows = [];
{ // admin list: photo-less first, grouped by category, ids visible, search by id
  const ctx = await browser.newContext({ viewport: view, locale: 'tr' }); await mock(ctx, true);
  const { p, errs } = await open(ctx, '#/admin/photos/izmir/yemek', true); await p.waitForSelector('.bigbtn'); await p.waitForTimeout(300);
  const heads = await p.$$eval('#il h3', (h) => h.map((x) => x.textContent));
  ok(/^Fotoğraf yok \(\d+\)/.test(heads[0] || ''), `admin food list starts with the photo-less group: ${heads}`);
  ok(await p.locator('#il .badge.warn', { hasText: 'Fotoğraf yok' }).count() === foodOf('izmir').filter((f) => f.category !== 'drink').length, 'badge on every photo-less dish');
  ok((await p.textContent('#il')).includes('izmir-boyoz'), 'item id is shown');
  await p.fill('#q', 'izmir-kumru'); ok(await p.locator('#il .bigbtn').count() === 1, 'search by id');
  await noOverflow(p, 'admin food list');
  await p.goto(base + '#/admin/photos/izmir/icecek'); await p.waitForSelector('.bigbtn');
  ok(await p.locator('#il .bigbtn').count() === foodOf('izmir').filter((f) => f.category === 'drink').length, 'drinks listed separately');
  ok(errs.length === 0, `admin food: console errors ${errs.slice(0, 2)}`);
  await ctx.close();
}
await browser.close(); server.close();
if (problems.length) { console.error('FOOD CHECK FAILED:\n- ' + problems.join('\n- ')); process.exit(1); }
console.log('food OK');
