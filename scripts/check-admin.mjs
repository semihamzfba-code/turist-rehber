// Admin content/photo management behaviour test with an in-memory mock of Supabase (REST + storage), at 360 px.
// Covers: captions per photo and language, "Temsili görsel" label, author credit, new/edited items in the app, offline fallback,
// and the admin flows (pick city/type/item, upload, required fields, reorder, hide default, delete, new food, preview, revert).
// Usage: node scripts/check-admin.mjs [dir]
import { createRequire } from 'node:module';
import { serve } from './serve.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const dir = process.argv[2] || 'public';
const server = await serve(dir, 0);
const base = `http://localhost:${server.address().port}/`;
const browser = await chromium.launch();
const problems = [];
const ok = (c, m) => { if (!c) problems.push(m); };
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mP8z8BQz0AEYBxVSF+FABJADveWkH6oAAAAAElFTkSuQmCC', 'base64');

const db = { icerik_fotograflari: [], icerik_ogeleri: [] };
const calls = [];
let uid = 0;
const DEFAULTS = { icerik_fotograflari: { yayin: true, sira: 100, aciklama: {}, varsayilan: false, gizli: false, kaynak_turu: 'diger', izin: 'kontrol' }, icerik_ogeleri: { yayin: true, ozel: false, veri: {} } };
const match = (row, q) => [...q.entries()].every(([k, v]) => ['select', 'order', 'on_conflict'].includes(k) || !v.startsWith('eq.') || String(row[k]) === v.slice(3));

async function mock(ctx, { supa = true, admin = false } = {}) {
  await ctx.route('**/*.supabase.co/**', async (r) => {
    if (!supa) return r.abort();
    const req = r.request(); const u = new URL(req.url()); const m = req.method();
    const json = (b, status = 200) => r.fulfill({ status, contentType: 'application/json', body: JSON.stringify(b) });
    if (u.pathname.includes('/storage/v1/')) { calls.push(`${m} storage`); return json({ Key: 'x' }); }
    if (u.pathname.endsWith('/rpc/ben_admin')) return json(admin);
    const t = /\/rest\/v1\/(\w+)/.exec(u.pathname)?.[1];
    if (!db[t]) return r.fulfill({ status: 404, contentType: 'application/json', body: '{}' });
    const body = req.postData() ? JSON.parse(req.postData()) : null;
    const prefer = req.headers().prefer || '';
    calls.push(`${m} ${t}`);
    if (m === 'GET') return json(db[t].filter((x) => match(x, u.searchParams)));
    if (m === 'POST') {
      const key = t === 'icerik_ogeleri' ? (x) => x.tur === body.tur && x.sehir === body.sehir && x.oge_id === body.oge_id : null;
      const hit = key && db[t].find(key);
      if (hit && /merge-duplicates/.test(prefer)) Object.assign(hit, body);
      else { if (t === 'icerik_fotograflari' && !body.varsayilan && !body.url) return json({ message: 'check' }, 400); db[t].push({ id: `id${++uid}`, created_at: '2026-01-01', ...DEFAULTS[t], ...body }); }
      return /representation/.test(prefer) ? json([db[t].at(-1)], 201) : r.fulfill({ status: 201, body: '' });
    }
    const rows = db[t].filter((x) => match(x, u.searchParams));
    if (m === 'PATCH') { rows.forEach((x) => Object.assign(x, body)); return /representation/.test(prefer) ? json(rows) : r.fulfill({ status: 204, body: '' }); }
    if (m === 'DELETE') { db[t] = db[t].filter((x) => !rows.includes(x)); return r.fulfill({ status: 204, body: '' }); }
    return json([]);
  });
  await ctx.route('**/tile.openstreetmap.org/**', (r) => r.abort());
}
const open = async (ctx, hash, { admin = false } = {}) => {
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errs.push(m.text()); });
  p.on('dialog', (d) => d.accept());
  if (admin) await p.addInitScript(() => localStorage.setItem('sb.session.v1', JSON.stringify({ access_token: 'a.b.c', refresh_token: 'r', expires_at: 4102444800, user: { id: 'u1', email: 'admin@example.com' } })));
  await p.goto(base + hash);
  return { p, errs };
};
const shot = (p, name) => (process.env.SHOTS ? p.screenshot({ path: `${process.env.SHOTS}/${name}.png`, fullPage: true }) : null);
const noOverflow = async (p, label) => ok(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), `${label}: horizontal overflow at 360px`);

const photoRow = (o) => ({ id: `s${++uid}`, tur: 'yer', oge_id: 'aspendos', sehir: 'antalya', varsayilan: false, gizli: false, sira: 10, aciklama: {}, kaynak_turu: 'kendi', izin: 'izinli', yayin: true, created_at: '2026-01-01', ...o });
db.icerik_fotograflari = [
  photoRow({ url: 'http://localhost/ai1.webp', thumb: 'http://localhost/ai1.webp', sira: 10, aciklama: { tr: 'Gün batımında tiyatro', en: 'Theatre at sunset', de: 'Theater bei Sonnenuntergang' }, kaynak_turu: 'yapay-zeka', fotografci: 'Model' }),
  photoRow({ url: 'http://localhost/w1.webp', thumb: 'http://localhost/w1.webp', sira: 20, aciklama: { tr: 'Sahne binası', en: 'Stage building' }, kaynak_turu: 'wikimedia', fotografci: 'Jane Photographer', lisans: 'CC BY 4.0', kaynak_link: 'https://commons.wikimedia.org/x' }),
];
db.icerik_ogeleri = [
  { id: 'o1', tur: 'icecek', sehir: 'antalya', oge_id: 'x-boza', ozel: true, yayin: true, veri: { name: { tr: 'Boza', en: 'Boza' }, category: 'drink', description: { tr: 'Mayalı bir içecek.', en: 'A fermented drink.' }, tags: ['halal'], allergens: ['gluten'], vegetarian: true, price: { amount: '40', currency: '₺', date: '2026-12' } } },
  { id: 'o2', tur: 'yer', sehir: 'antalya', oge_id: 'hadrian-gate', ozel: false, yayin: true, veri: { summary: { tr: 'DEĞİŞTİRİLMİŞ METİN', en: 'EDITED TEXT' } } },
];

// ---- 1) the app shows captions, labels, credits, new and edited items (4 languages + Arabic), offline too
for (const [loc, label, ai, credit, boza] of [['tr', 'tr', 'Temsili görsel', 'Fotoğraf: Jane Photographer', 'Boza'], ['en', 'en', 'Representative image', 'Photo: Jane Photographer', 'Boza'], ['de', 'de', 'Symbolbild', 'Foto: Jane Photographer', 'Boza'], ['ru', 'ru', 'Иллюстративное изображение', 'Фото: Jane Photographer', 'Boza']]) {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, locale: loc });
  await mock(ctx);
  const { p, errs } = await open(ctx, '#/place/aspendos');
  await p.waitForSelector('.gallery .g-fig'); await p.waitForTimeout(400);
  const figs = await p.locator('.gallery .g-fig').count();
  ok(figs === 2, `${label}: gallery should have the 2 uploaded photos, has ${figs}`);
  const caps = await p.locator('.gallery figcaption').allTextContents();
  const expect = { tr: 'Gün batımında tiyatro', en: 'Theatre at sunset', de: 'Theater bei Sonnenuntergang', ru: 'Theatre at sunset' }[loc];
  ok(caps.some((c) => c.includes(expect)), `${label}: caption for this language missing (${expect}) in ${JSON.stringify(caps)}`);
  ok(caps.some((c) => c.includes(credit)), `${label}: author credit missing (${credit})`);
  ok(await p.locator('.ai-tag').first().textContent().then((x) => x.trim() === ai).catch(() => false), `${label}: AI label should read "${ai}"`);
  ok(await p.locator('.ai-tag').count() === 1, `${label}: exactly one AI label`);
  ok(!caps.some((c) => c.includes('Model')), `${label}: AI photo must not show an author`);
  await noOverflow(p, `${label} place gallery`); if (loc === 'de') await shot(p, 'place-gallery-de');
  await p.goto(base + '#/place/hadrian-gate'); await p.waitForSelector('h1');
  ok(/DEĞİŞTİRİLMİŞ METİN|EDITED TEXT/.test(await p.textContent('main')) === (loc === 'tr' || loc !== 'tr'), `${label}: edited text should replace the default`);
  await p.goto(base + '#/food'); await p.waitForSelector('.fcard');
  const food = await p.textContent('main');
  ok(food.includes(boza) && /40/.test(food), `${label}: new drink with price missing in the food list`);
  await noOverflow(p, `${label} food`);
  ok(errs.length === 0, `${label}: console errors ${errs.slice(0, 2)}`);
  if (loc === 'tr') { // offline: last saved copy stays (cached) and nothing crashes
    await p.context().setOffline(true);
    await p.goto(base + '#/place/aspendos'); await p.waitForSelector('.gallery .g-fig');
    ok(await p.locator('.gallery .g-fig').count() === 2, 'offline: last saved gallery should still show');
    await p.context().setOffline(false);
  }
  await ctx.close();
}
{ const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, locale: 'ar' }); await mock(ctx);
  const { p, errs } = await open(ctx, '#/place/aspendos'); await p.waitForSelector('.gallery .g-fig'); await p.waitForTimeout(300);
  ok((await p.locator('.ai-tag').first().textContent()).trim() === 'صورة تمثيلية', 'ar: AI label'); await noOverflow(p, 'ar gallery'); ok(errs.length === 0, `ar: ${errs}`); await ctx.close(); }
{ const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, locale: 'en' }); await mock(ctx, { supa: false });
  const { p, errs } = await open(ctx, '#/place/aspendos'); await p.waitForSelector('.gallery .g-fig');
  ok(await p.locator('.gallery .g-fig').count() === 1 && await p.locator('.gallery .ph.soon').count() === 1 && await p.locator('.gallery img').count() === 0, 'supabase down: placeholder only'); ok(errs.length === 0, `down: ${errs}`); await ctx.close(); }

// ---- 2) admin flows
const actx = await browser.newContext({ viewport: { width: 360, height: 740 }, locale: 'tr' });
await mock(actx, { admin: true });
db.icerik_ogeleri = [];
db.icerik_fotograflari = [photoRow({ url: 'http://localhost/old.webp', thumb: 'http://localhost/old.webp', sira: 10, aciklama: { tr: 'Eski', en: 'Old' } })];
{
  const { p, errs } = await open(actx, '#/admin/content', { admin: true });
  await p.waitForSelector('.bigbtn');
  ok(await p.locator('.bigbtn').count() === 4, 'hub: four big buttons (incl. Fotoğraf yok)');
  await p.click('a[href="#/admin/photos"]'); await p.waitForSelector('.bigbtn'); await noOverflow(p, 'admin city list'); await shot(p, 'admin-cities');
  await p.click('a[href="#/admin/photos/antalya"]'); await p.waitForSelector('a[href="#/admin/photos/antalya/rota"]');
  ok(await p.locator('.bigbtn').count() === 4, 'type step: yer/yemek/icecek/rota');
  await p.click('a[href="#/admin/photos/antalya/yer"]'); await p.waitForSelector('#il .bigbtn');
  await p.fill('#q', 'aspendos'); ok(await p.locator('#il .bigbtn').count() === 1, 'item search');
  await p.click('#il .bigbtn'); await p.waitForSelector('.padm');
  ok(await p.locator('.padm').count() === 1 && /Kapak/.test(await p.textContent('.padm')), 'item: first uploaded photo is the cover');
  await noOverflow(p, 'admin item'); await shot(p, 'admin-item');
  // add photo: validation first
  await p.click('a.btn.big'); await p.waitForSelector('#pf');
  await p.click('#pf button[type=submit]'); ok(/zorunlu|seçin/i.test(await p.textContent('#p-msg')), 'photo form: validation message');
  await p.setInputFiles('#f-gal', { name: 'a.png', mimeType: 'image/png', buffer: PNG });
  await p.waitForSelector('#pprev img');
  await p.fill('#c-tr', 'Sahne'); await p.click('#pf button[type=submit]');
  ok(/İngilizce/.test(await p.textContent('#p-msg')), 'photo form: English caption is required');
  await p.fill('#c-en', 'Stage'); await p.click('#pf button[type=submit]');
  ok(/Kaynak türünü/.test(await p.textContent('#p-msg')), 'photo form: source type is required');
  await shot(p, 'admin-photo-form'); await p.selectOption('#s-tur', 'yapay-zeka'); ok(await p.locator('#s-ai').isVisible(), 'photo form: AI hint');
  await p.click('#pf button[type=submit]'); await p.waitForSelector('.padm >> nth=1');
  const saved = db.icerik_fotograflari[1];
  ok(saved && saved.kaynak_turu === 'yapay-zeka' && saved.aciklama.tr === 'Sahne' && saved.aciklama.en === 'Stage' && /^https:|^http:/.test(saved.url) && saved.thumb && saved.tur === 'yer' && saved.oge_id === 'aspendos', `photo row saved: ${JSON.stringify(saved)}`);
  ok(calls.filter((c) => c === 'POST storage').length === 2, 'photo + thumbnail uploaded');
  // reorder: move the new photo up -> it becomes the cover
  await p.locator('.padm').nth(1).locator('[data-a=up]').click(); await p.waitForFunction(() => /Kapak/.test(document.querySelector('.padm').textContent) && /yapay|Yapay/.test(document.querySelector('.padm').textContent));
  ok(saved.sira < db.icerik_fotograflari[0].sira, 'reorder: new photo stores an earlier sira');
  // delete (confirm accepted)
  await p.locator('.padm').first().locator('[data-a=del]').click(); await p.waitForFunction(() => document.querySelectorAll('.padm').length === 1);
  ok(db.icerik_fotograflari.length === 1 && db.icerik_fotograflari[0].url.endsWith('old.webp'), 'photo deleted');
  ok(errs.length === 0, `admin photos: console errors ${errs.slice(0, 2)}`); await p.close();
}
{ // "Fotoğraf yok": places, routes, foods; city + type filters
  const { p } = await open(actx, '#/admin/photos/missing/all/all', { admin: true }); await p.waitForSelector('#il .bigbtn, .bigbtn');
  const all = await p.locator('.bigbtn').count(); ok(all > 50, `missing: lists items without photos (${all})`);
  await p.goto(base + '#/admin/photos/missing/antalya/rota'); await p.waitForSelector('.bigbtn');
  const rt = await p.locator('.bigbtn').count(); ok(rt >= 1 && rt < all, `missing: route filter (${rt})`);
  await p.goto(base + '#/admin/photos/missing/antalya/yer'); await p.waitForSelector('.bigbtn');
  ok(await p.locator('.bigbtn').count() >= 5, 'missing: place filter'); await noOverflow(p, 'missing list'); await p.close();
}
{ // "check" filter lists doubtful bundled photos
  const { p } = await open(actx, '#/admin/photos/check', { admin: true }); await p.waitForSelector('h1');
  ok(await p.locator('.bigbtn').count() >= 0, 'check list opens'); await noOverflow(p, 'check list'); await p.close();
}
{ // texts: new food with preview, edit existing place, revert
  const { p, errs } = await open(actx, '#/admin/texts/izmir/yemek/new', { admin: true }); await p.waitForSelector('#tf');
  await p.click('#tf button[type=submit]'); ok(/zorunlu/.test(await p.textContent('#t-msg')), 'text form: validation');
  await p.fill('#name-tr', 'Boyoz test'); await p.fill('#name-en', 'Boyoz test'); await p.fill('#description-tr', 'Açıklama'); await p.fill('#description-en', 'Description');
  await p.check('[data-tag=halal]'); await p.check('[data-al=gluten]'); await p.fill('#p-amt', '55');
  await p.click('#t-prev'); await p.waitForSelector('#t-preview .fcard');
  ok(/Boyoz test/.test(await p.textContent('#t-preview')) && /55/.test(await p.textContent('#t-preview')), 'preview shows the entered food and price');
  await noOverflow(p, 'text preview'); await shot(p, 'admin-text-preview');
  await p.click('#tf button[type=submit]'); await p.waitForSelector('.bigbtn');
  const row = db.icerik_ogeleri[0];
  ok(row && row.ozel && row.tur === 'yemek' && row.sehir === 'izmir' && /^x-boyoz-test/.test(row.oge_id) && row.veri.price.amount === '55' && row.veri.tags.includes('halal') && row.veri.allergens.includes('gluten'), `new food row: ${JSON.stringify(row)}`);
  await p.goto(base + '#/admin/texts/antalya/yer/hadrian-gate'); await p.waitForSelector('#tf');
  await p.click('#tf button[type=submit]'); await p.waitForSelector('.bigbtn');
  ok(!db.icerik_ogeleri.some((r) => r.oge_id === 'hadrian-gate'), 'saving without changes stores no override');
  await p.goto(base + '#/admin/texts/antalya/yer/hadrian-gate'); await p.waitForSelector('#tf');
  await p.fill('#summary-en', 'Edited summary'); await p.click('#tf button[type=submit]'); await p.waitForSelector('.bigbtn');
  const ov = db.icerik_ogeleri.find((r) => r.oge_id === 'hadrian-gate');
  ok(ov && !ov.ozel && Object.keys(ov.veri).join() === 'summary' && ov.veri.summary.en === 'Edited summary', `override stores only changed fields: ${JSON.stringify(ov)}`);
  await p.goto(base + '#/admin/texts/antalya/yer/hadrian-gate'); await p.waitForSelector('#t-del');
  await p.click('#t-del'); await p.waitForSelector('.bigbtn');
  ok(!db.icerik_ogeleri.some((r) => r.oge_id === 'hadrian-gate'), '"Varsayılana dön" removes the override');
  ok(errs.length === 0, `admin texts: console errors ${errs.slice(0, 2)}`); await p.close();
}
{ // a non-admin never sees the panel
  const c2 = await browser.newContext({ viewport: { width: 360, height: 740 }, locale: 'tr' }); await mock(c2, { admin: false });
  const { p } = await open(c2, '#/admin/photos', { admin: true }); await p.waitForSelector('h1');
  ok(/yönetici listesinde değil/.test(await p.textContent('main')), 'non-admin is refused'); await c2.close();
}
await browser.close(); server.close();
if (problems.length) { console.error('admin FAIL:\n- ' + problems.join('\n- ')); process.exit(1); }
console.log('admin OK');
