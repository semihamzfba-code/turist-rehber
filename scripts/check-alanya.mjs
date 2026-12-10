// Alanya at 360 px in several languages (mock Supabase, no network): city list, placeholders instead of photos, place pages (tips, castle sections,
// "Recommended tours" from partner businesses), the health screen (112, state hospital directions, nearby button, admin-added facilities),
// the link from Antalya, shared food records, the admin "Fotoğraf yok" filter and the admin health screen.
// Usage: node scripts/check-alanya.mjs [dir]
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
const rd = (f) => JSON.parse(fs.readFileSync(path.join(dir, 'data', ...f.split('/')), 'utf8'));
const places = rd('alanya/places.json');
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mP8z8BQz0AEYBxVSF+FABJADveWkH6oAAAAAElFTkSuQmCC';
const db = {
  isletmeler: [{ id: 'b-tur', ad: 'Deneme Tur', tur: 'tur', sehir: 'alanya', aktif: true, one_cikan: false, sira: 1, fotograflar: [], aciklama: {} },
    { id: 'b-tur2', ad: 'Antalya Tur', tur: 'tur', sehir: 'antalya', aktif: true, one_cikan: false, sira: 1, fotograflar: [], aciklama: {} }],
  saglik_kuruluslari: [{ id: 'h1', sehir: 'alanya', ad: 'Deneme Kliniği', tur: 'ozel', adres: 'Test adresi', telefon: '+90 000 000 00 00', whatsapp: '900000000000', diller: 'English', yedi_yirmidort: true, lat: 36.54, lng: 32.0, aktif: true, sira: 1 }],
  icerik_fotograflari: [],
};
const writes = [];
async function mock(ctx, admin = false) {
  await ctx.route('**/*.supabase.co/**', async (r) => {
    const req = r.request(); const u = new URL(req.url()); const m = req.method();
    const json = (b, s = 200) => r.fulfill({ status: s, contentType: 'application/json', body: JSON.stringify(b) });
    if (u.pathname.endsWith('/rpc/ben_admin')) return json(admin);
    const t = /\/rest\/v1\/(\w+)/.exec(u.pathname)?.[1];
    if (!t || !(t in db)) return json([]);
    if (m === 'GET') { const sc = u.searchParams.get('sehir'); return json(db[t].filter((x) => !sc || x.sehir === sc.replace('eq.', ''))); }
    writes.push({ t, m, body: req.postData() && JSON.parse(req.postData()) });
    return r.fulfill({ status: 201, body: '' });
  });
  await ctx.route('**/tile.openstreetmap.org/**', (r) => r.abort());
}
const open = async (ctx, hash, { admin = false, city = 'alanya' } = {}) => {
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errs.push(m.text()); });
  await p.addInitScript(([a, c]) => { localStorage.setItem('city', c); if (a) localStorage.setItem('sb.session.v1', JSON.stringify({ access_token: 'a.b.c', refresh_token: 'r', expires_at: 4102444800, user: { id: 'u1', email: 'a@b.c' } })); }, [admin, city]);
  await p.goto(base + hash);
  return { p, errs };
};
const noOverflow = async (p, label) => ok(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), `${label}: horizontal overflow at 360px`);

for (const loc of ['en', 'tr', 'de', 'ru', 'pl', 'uk', 'ar', 'nl']) {
  const ctx = await browser.newContext({ viewport: view, locale: loc }); await mock(ctx);
  { // home: city list, each of Antalya and Alanya links to the other
    const { p, errs } = await open(ctx, '#/');
    await p.waitForSelector('#city-select');
    ok((await p.locator('#city-select option').allTextContents()).length === 6, `${loc}: six cities in the picker`);
    ok(await p.locator('#city-select option[value=alanya]').count() === 1, `${loc}: Alanya in the picker`);
    ok(await p.locator('[data-go=antalya]').count() === 1, `${loc}: Alanya home links back to Antalya`);
    await noOverflow(p, `${loc} home`); ok(errs.length === 0, `${loc} home errors ${errs}`); await p.close();
  }
  { // places list: all 36, photo placeholders, no images
    const { p, errs } = await open(ctx, '#/places');
    await p.waitForSelector('.pcard'); await p.waitForTimeout(300);
    ok(await p.locator('.plist .pcard').count() === places.length, `${loc}: ${places.length} Alanya places listed`);
    ok(await p.locator('.plist .pcard img').count() === 0, `${loc}: no images on place cards`);
    ok(await p.locator('.plist .pcard .ph.soon').count() === places.length, `${loc}: placeholder on every place card`);
    await noOverflow(p, `${loc} places`); ok(errs.length === 0, `${loc} places errors ${errs}`); await p.close();
  }
  await ctx.close();
}

const ctx = await browser.newContext({ viewport: view, locale: 'en' }); await mock(ctx);
{ // castle page: sub-sections and tips tile; no photo
  const { p, errs } = await open(ctx, '#/place/alanya-castle'); await p.waitForSelector('h1'); await p.waitForTimeout(300);
  ok(await p.locator('details.acc').count() === 5, 'castle has 5 sub-sections');
  ok(await p.locator('.gallery img').count() === 0, 'castle: no photo');
  ok(await p.locator('.gallery .soon').count() >= 1, 'castle: placeholder');
  await noOverflow(p, 'castle'); ok(errs.length === 0, `castle errors ${errs}`); await p.close();
}
for (const id of ['damlatas-cave', 'kleopatra-beach', 'sapadere-canyon']) {
  const { p } = await open(ctx, `#/place/${id}`); await p.waitForSelector('h1'); await p.waitForTimeout(200);
  ok(/Tips and safety/.test(await p.textContent('.infos')), `${id}: tips tile`);
  await noOverflow(p, id); await p.close();
}
{ // activity page shows the partner tours of this city only
  const { p } = await open(ctx, '#/place/boat-tours'); await p.waitForSelector('h1'); await p.waitForSelector('#tours .biz', { timeout: 4000 }).catch(() => {});
  ok(/Recommended tours/.test(await p.textContent('#tours')), 'boat tours: Recommended tours heading');
  ok(await p.locator('#tours .biz').count() === 1 && /Deneme Tur/.test(await p.textContent('#tours')), 'boat tours: only Alanya partner tours');
  const q = await open(ctx, '#/place/alanya-castle'); await q.p.waitForSelector('h1'); await q.p.waitForTimeout(300);
  ok(await q.p.locator('#tours .biz').count() === 0, 'history page: no tours block'); await q.p.close();
  await noOverflow(p, 'boat tours'); await p.close();
}
{ // health screen
  const { p, errs } = await open(ctx, '#/health'); await p.waitForSelector('.sos'); await p.waitForTimeout(400);
  ok(await p.getAttribute('.sos', 'href') === 'tel:112', '112 is a tel: link');
  ok((await p.locator('.sos').boundingBox()).y < 260, '112 is at the top');
  ok(/ambulance, police, fire brigade and gendarmerie/.test(await p.textContent('main')), 'explains what 112 covers');
  const txt = await p.textContent('#state-hospital');
  ok(/Alanya Eğitim ve Araştırma Hastanesi/.test(txt) && !/\d{3}[ -]\d{3}/.test(txt), 'state hospital: name only, no invented number');
  ok(/openstreetmap\.org\/search/.test(await p.getAttribute('#state-hospital a.btn', 'href')), 'state hospital: directions search link');
  ok(await p.locator('#private-hospitals a[href^="geo:"]').count() === 1, 'hospitals near me opens the map app');
  ok(await p.locator('#facilities .fac').count() === 1 && /Deneme Kliniği/.test(await p.textContent('#facilities')), 'admin-added facility listed');
  ok(await p.locator('#facilities a[href="tel:+900000000000"]').count() === 1, 'facility phone link');
  ok(await p.locator('details.acc').count() === 7, 'seven health guide cards');
  await noOverflow(p, 'health'); ok(errs.length === 0, `health errors ${errs}`);
  await p.goto(base + '#/emergency'); await p.waitForSelector('a[href="#/health"]'); ok(true, 'emergency links to health');
  await p.close();
}
{ // other cities: no health link, health redirects
  const { p } = await open(ctx, '#/emergency', { city: 'antalya' }); await p.waitForSelector('.sos');
  ok(await p.locator('a[href="#/health"]').count() === 0, 'Antalya emergency: no health link');
  await p.goto(base + '#/health'); await p.waitForTimeout(500); ok(/#\/emergency/.test(p.url()), 'health redirects where a city has none'); await p.close();
}
{ // Antalya links to Alanya
  const { p } = await open(ctx, '#/', { city: 'antalya' }); await p.waitForSelector('[data-go=alanya]');
  await p.click('[data-go=alanya]'); await p.waitForFunction(() => document.querySelector('.eyebrow')?.textContent.trim() === 'Alanya');
  ok(true, 'link card switches to Alanya'); await p.close();
}
{ // food: 5 items, three shared with Antalya, photo uploaded once shows in both
  db.icerik_fotograflari = [{ id: 'p1', tur: 'icecek', oge_id: 'antalya-alanya-badem-kahvesi', sehir: 'antalya', varsayilan: false, url: PNG, thumb: PNG, sira: 10, aciklama: { en: 'x' }, kaynak_turu: 'kendi', izin: 'izinli', yayin: true }];
  for (const city of ['alanya', 'antalya']) {
    const { p } = await open(ctx, '#/food', { city }); await p.waitForSelector('.fcard'); await p.waitForTimeout(900);
    ok(await p.locator('.fcard img').count() === 1, `${city}: shared drink photo shows`);
    if (city === 'alanya') ok(await p.locator('.fcard').count() === 5, 'Alanya has 5 foods');
    await p.close();
  }
  db.icerik_fotograflari = [];
}
{ // search finds Alanya places
  const { p } = await open(ctx, '#/search?q=Kleopatra'); await p.waitForTimeout(800);
  ok(/Cleopatra|Kleopatra|Kleopatra Beach/i.test(await p.textContent('main')), 'search finds Cleopatra Beach');
  await p.close();
}
await ctx.close();
{ // admin
  const actx = await browser.newContext({ viewport: view, locale: 'tr' }); await mock(actx, true);
  const { p, errs } = await open(actx, '#/admin/photos/missing/alanya/all', { admin: true });
  await p.waitForSelector('.bigs'); await p.waitForTimeout(500);
  const n = await p.locator('.bigs .bigbtn').count();
  ok(n >= places.length + 8 + 5, `admin Fotoğraf yok lists Alanya places, routes and foods (${n})`);
  for (const tur of ['yer', 'rota', 'yemek']) {
    await p.goto(base + `#/admin/photos/missing/alanya/${tur}`); await p.waitForTimeout(400);
    ok(await p.locator('.bigs .bigbtn').count() > 0, `admin Fotoğraf yok: alanya/${tur}`);
  }
  await p.goto(base + '#/admin/health'); await p.waitForSelector('.adm'); ok(/Deneme Kliniği/.test(await p.textContent('main')), 'admin health list');
  await p.goto(base + '#/admin/healthedit/new'); await p.waitForSelector('#hf');
  ok((await p.locator('#h-sehir option').allTextContents()).join() === 'Alanya', 'admin health: city menu has Alanya');
  ok((await p.locator('#h-tur option').allTextContents()).length === 4, 'admin health: four facility types');
  await p.fill('#h-ad', 'Yeni Eczane'); await p.selectOption('#h-tur', 'eczane'); await p.fill('#h-tel', '+90 242 000 00 00'); await p.check('#h-247');
  await p.click('#hf button[type=submit]'); await p.waitForTimeout(500);
  const w = writes.find((x) => x.t === 'saglik_kuruluslari' && x.m === 'POST');
  ok(w && w.body.tur === 'eczane' && w.body.sehir === 'alanya' && w.body.yedi_yirmidort === true, 'admin health: saved with type, city and 24/7');
  await p.goto(base + '#/admin/events'); await p.waitForTimeout(300);
  await p.goto(base + '#/admin/edit/new'); await p.waitForSelector('#f-sehir');
  ok((await p.locator('#f-sehir option').allTextContents()).includes('Alanya'), 'business form: city menu has Alanya');
  await noOverflow(p, 'admin'); ok(errs.length === 0, `admin errors ${errs.slice(0, 2)}`);
  await actx.close();
}
await browser.close(); server.close();
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
console.log('alanya OK');
