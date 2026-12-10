// City management + removed-city behaviour, at 360 px, with an in-memory mock of Supabase.
// Covers: Pamukkale/Fethiye are nowhere (app + admin, even when the database still holds rows for them), hidden cities vanish from the
// app (city picker, search, map, events) and from admin forms, order changes apply, the confirmation shows counts, offline keeps the last list.
// Usage: node scripts/check-cities.mjs [dir]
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
const GONE = /pamukkale|fethiye|ölüdeniz|oludeniz|saklıkent|saklikent|kelebekler|hierapolis|denizli/i;

const db = {
  sehir_ayarlari: [],
  isletmeler: [
    { id: 'b1', ad: 'Antalya Balık', tur: 'restoran', sehir: 'antalya', aktif: true, one_cikan: false, sira: 1, fotograflar: [], aciklama: {} },
    { id: 'b2', ad: 'Eski Kayıt', tur: 'restoran', sehir: 'pamukkale', aktif: true, one_cikan: false, sira: 1, fotograflar: [], aciklama: {} },
    { id: 'b3', ad: 'Bodrum Tur', tur: 'tur', sehir: 'bodrum', aktif: true, one_cikan: false, sira: 1, fotograflar: [], aciklama: {} },
  ],
  etkinlikler: [
    { id: 'e1', ad: 'Antalya Konser', sehir: 'antalya', baslangic: '2099-01-01', bitis: '2099-01-02', kategori: 'konser', aktif: true, ornek: false, aciklama: {} },
    { id: 'e2', ad: 'Eski Festival', sehir: 'fethiye', baslangic: '2099-01-01', bitis: '2099-01-02', kategori: 'festival', aktif: true, ornek: false, aciklama: {} },
  ],
  icerik_fotograflari: [{ id: 'p1', tur: 'yer', oge_id: 'aspendos', sehir: 'pamukkale', varsayilan: false, url: 'http://localhost/x.webp', sira: 1, aciklama: {}, kaynak_turu: 'kendi', izin: 'kontrol', yayin: true }],
  icerik_ogeleri: [{ id: 'o1', tur: 'yer', sehir: 'fethiye', oge_id: 'x-eski', ozel: true, yayin: true, veri: { name: { tr: 'Eski yer', en: 'Old place' } } }],
};
const rpcs = {
  admin_puanlar: () => [{ yer_id: 'tlos', adet: 3, genel: 4, manzara: 4, deger: 4, temizlik: 4, ulasim: 4, sakin: 4, manzara_n: 3, deger_n: 3, temizlik_n: 3, ulasim_n: 3, sakin_n: 3 },
    { yer_id: 'aspendos', adet: 6, genel: 5, manzara: 5, deger: 5, temizlik: 5, ulasim: 5, sakin: 5, manzara_n: 6, deger_n: 6, temizlik_n: 6, ulasim_n: 6, sakin_n: 6 }],
  istatistik: () => ['b1', 'b2', 'b3'].map((id) => ({ isletme_id: id, ad: db.isletmeler.find((b) => b.id === id).ad, tur: 'restoran', goruntuleme: 1, whatsapp: 0, arama: 0, yol_tarifi: 0, bilgi: 0, rezervasyon: 0 })),
  genel_ozet: () => [{ uye_sayisi: 1, indirim_kodu: 0, indirim_kullanildi: 0 }],
  yer_puan_ozeti: () => [],
};
const match = (row, q) => [...q.entries()].every(([k, v]) => ['select', 'order', 'on_conflict'].includes(k) || !v.startsWith('eq.') || String(row[k]) === v.slice(3));
const writes = [];

async function mock(ctx, { supa = true, admin = false } = {}) {
  await ctx.route('**/*.supabase.co/**', async (r) => {
    if (!supa) return r.abort();
    const req = r.request(); const u = new URL(req.url()); const m = req.method();
    const json = (b, status = 200) => r.fulfill({ status, contentType: 'application/json', body: JSON.stringify(b) });
    const name = /\/rpc\/(\w+)/.exec(u.pathname)?.[1];
    if (name === 'ben_admin') return json(admin);
    if (name && rpcs[name]) return json(rpcs[name]());
    const t = /\/rest\/v1\/(\w+)/.exec(u.pathname)?.[1];
    if (!db[t]) return r.fulfill({ status: 404, contentType: 'application/json', body: '{}' });
    const body = req.postData() ? JSON.parse(req.postData()) : null;
    if (m === 'GET') return json(db[t].filter((x) => match(x, u.searchParams)));
    if (m === 'POST' && t === 'sehir_ayarlari') {
      if (!admin) return json({ message: 'rls' }, 403);
      writes.push(body);
      for (const row of body) { const hit = db[t].find((x) => x.sehir === row.sehir); if (hit) Object.assign(hit, row); else db[t].push(row); }
      return r.fulfill({ status: 201, body: '' });
    }
    return json([]);
  });
  await ctx.route('**/tile.openstreetmap.org/**', (r) => r.abort());
}
const open = async (ctx, hash, { admin = false, dialogs } = {}) => {
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errs.push(m.text()); });
  p.on('dialog', (d) => { dialogs?.push(d.message()); d.accept(); });
  if (admin) await p.addInitScript(() => localStorage.setItem('sb.session.v1', JSON.stringify({ access_token: 'a.b.c', refresh_token: 'r', expires_at: 4102444800, user: { id: 'u1', email: 'admin@example.com' } })));
  await p.goto(base + hash);
  return { p, errs };
};
const noOverflow = async (p, label) => ok(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), `${label}: horizontal overflow at 360px`);
const options = (p, sel) => p.$$eval(`${sel} option`, (o) => o.map((x) => x.value));
const view = { width: 360, height: 740 };

// ---- 1) app: nothing about the removed cities, in four languages
for (const loc of ['en', 'de', 'ru', 'tr']) {
  const ctx = await browser.newContext({ viewport: view, locale: loc }); await mock(ctx);
  const { p, errs } = await open(ctx, '#/');
  await p.waitForSelector('#city-select');
  const opts = await options(p, '#city-select');
  ok(opts.join() === 'antalya,istanbul,cappadocia,bodrum,izmir,alanya', `${loc}: city picker ${opts}`);
  ok(!GONE.test(await p.textContent('body')), `${loc}: home mentions a removed city`);
  await noOverflow(p, `${loc} home`);
  await p.goto(base + '#/search'); await p.waitForSelector('input[type=search], input');
  await p.fill('input[type=search], #q, input', 'pamukkale'); await p.waitForTimeout(500);
  ok(!GONE.test((await p.textContent('main')).replace(/pamukkale/i, '')), `${loc}: search shows removed content`);
  await p.fill('input[type=search], #q, input', 'ephesus'); await p.waitForTimeout(500);
  await noOverflow(p, `${loc} search`);
  await p.goto(base + '#/map'); await p.waitForSelector('#map, .leaflet-container, main'); await p.waitForTimeout(600);
  ok(!GONE.test(await p.textContent('main')), `${loc}: map mentions a removed city`);
  await noOverflow(p, `${loc} map`);
  await p.goto(base + '#/events'); await p.waitForSelector('h1'); await p.check('#ev-all'); await p.waitForTimeout(300);
  ok(!/Eski Festival/.test(await p.textContent('main')), `${loc}: event of a removed city is shown`);
  ok(errs.length === 0, `${loc}: console errors ${errs.slice(0, 2)}`);
  await ctx.close();
}
{ // a user whose saved city is a removed one lands on the default city
  const ctx = await browser.newContext({ viewport: view, locale: 'en' }); await mock(ctx);
  const p = await ctx.newPage(); await p.addInitScript(() => localStorage.setItem('city', 'pamukkale'));
  await p.goto(base + '#/'); await p.waitForSelector('#city-select');
  ok(await p.inputValue('#city-select') === 'antalya', 'saved removed city falls back to the default');
  await ctx.close();
}

// ---- 2) a hidden city and a new order set in the database reach the app; offline keeps the last list
db.sehir_ayarlari = [{ sehir: 'izmir', yayinda: true, sira: 5 }, { sehir: 'antalya', yayinda: true, sira: 10 }, { sehir: 'bodrum', yayinda: false, sira: 40 }];
{
  const ctx = await browser.newContext({ viewport: view, locale: 'en' }); await mock(ctx);
  const { p, errs } = await open(ctx, '#/'); await p.waitForSelector('#city-select'); await p.waitForTimeout(700);
  const opts = await options(p, '#city-select');
  ok(opts.join() === 'izmir,antalya,istanbul,cappadocia,alanya', `settings applied in the app: ${opts}`);
  await p.goto(base + '#/search'); await p.waitForSelector('input'); await p.fill('input', 'bodrum'); await p.waitForTimeout(500);
  ok(!/bodrum castle|bodrum-castle/i.test(await p.textContent('main')), 'search: a hidden city\'s places are not found');
  await p.context().setOffline(true);
  await p.goto(base + '#/'); await p.waitForSelector('#city-select');
  ok((await options(p, '#city-select')).join() === 'izmir,antalya,istanbul,cappadocia,alanya', 'offline: last known city list is used');
  await p.context().setOffline(false);
  ok(errs.length === 0, `settings: console errors ${errs.slice(0, 2)}`);
  await ctx.close();
}
{ // supabase down from the start and nothing cached: bundled list
  const ctx = await browser.newContext({ viewport: view, locale: 'en' }); await mock(ctx, { supa: false });
  const { p } = await open(ctx, '#/'); await p.waitForSelector('#city-select');
  ok((await options(p, '#city-select')).join() === 'antalya,istanbul,cappadocia,bodrum,izmir,alanya', 'no database, no cache: bundled list');
  await ctx.close();
}
db.sehir_ayarlari = [];

// ---- 3) admin: no removed city anywhere, city management works
const actx = await browser.newContext({ viewport: view, locale: 'tr' }); await mock(actx, { admin: true });
const dialogs = [];
{
  const { p, errs } = await open(actx, '#/admin', { admin: true, dialogs });
  await p.waitForSelector('.adm'); await p.waitForTimeout(300);
  ok(await p.locator('.adm').count() === 2, 'admin list: only businesses of listed cities');
  ok(!GONE.test(await p.textContent('main')), 'admin businesses: removed city visible');
  ok(!GONE.test(JSON.stringify(await options(p, '#a-sehir'))), 'admin businesses: city filter has a removed city');
  await noOverflow(p, 'admin businesses');
  for (const [hash, sel, label] of [['#/admin/stats', '.card', 'stats'], ['#/admin/reviews', 'h2', 'reviews'], ['#/admin/events', '.adm', 'events'], ['#/admin/content', '.bigbtn', 'content'], ['#/admin/photos', '.bigbtn', 'photo cities'], ['#/admin/texts', '.bigbtn', 'text cities'], ['#/admin/photos/pamukkale', '.bigbtn', 'photo removed-city url'], ['#/admin/photos/check', 'h1', 'check list'], ['#/admin/edit/new', '#f-sehir', 'new business'], ['#/admin/event/new', '#e-sehir', 'new event']]) {
    await p.goto(base + hash); await p.waitForSelector(sel); await p.waitForTimeout(400);
    ok(!GONE.test(await p.textContent('main')), `admin ${label}: removed city visible`);
    if (hash.endsWith('/new')) ok(!GONE.test(JSON.stringify(await options(p, sel))), `admin ${label}: removed city in the city menu`);
    await noOverflow(p, `admin ${label}`);
  }
  await p.goto(base + '#/admin/stats'); await p.waitForSelector('.card'); ok(!/Eski Kayıt/.test(await p.textContent('main')), 'stats: removed-city business listed');
  await p.goto(base + '#/admin/reviews'); await p.waitForSelector('h2'); ok(!/tlos/.test(await p.textContent('main')) && /aspendos/.test(await p.textContent('main')), 'reviews: only places the app lists');
  await p.goto(base + '#/admin/events'); await p.waitForSelector('.adm'); ok(await p.locator('.adm').count() === 1, 'admin events: only listed cities');
  ok(errs.length === 0, `admin pages: console errors ${errs.slice(0, 2)}`);

  // city management
  await p.goto(base + '#/admin/cities'); await p.waitForSelector('#clist .adm');
  const names = () => p.$$eval('#clist .adm h3', (h) => h.map((x) => x.textContent.replace(/\s*\(.*$/, '').trim()));
  ok((await names()).join() === 'Antalya,İstanbul,Kapadokya,Bodrum,İzmir ve Efes,Alanya', `city list: ${await names()}`);
  ok(!GONE.test(await p.textContent('main')), 'city management: removed city visible');
  await noOverflow(p, 'city management');
  ok(await p.locator('#clist .adm [data-a=pub][aria-pressed=true]').count() === 6, 'all cities start published');
  // reorder
  await p.click('.adm[data-id=istanbul] [data-a=up]'); await p.waitForFunction(() => /Sıra kaydedildi/.test(document.querySelector('#cmsg')?.textContent || ''));
  ok((await names()).join() === 'İstanbul,Antalya,Kapadokya,Bodrum,İzmir ve Efes,Alanya', `after up: ${await names()}`);
  ok(db.sehir_ayarlari.find((r) => r.sehir === 'istanbul')?.sira === 10, 'order saved to the database');
  ok(await p.locator('.adm:first-child [data-a=up]').isDisabled(), 'first city cannot move up');
  await p.click('.adm[data-id=istanbul] [data-a=down]'); await p.waitForTimeout(400);
  ok((await names()).join() === 'Antalya,İstanbul,Kapadokya,Bodrum,İzmir ve Efes,Alanya', 'moved back down');
  // hide with confirmation summary
  dialogs.length = 0;
  await p.click('.adm[data-id=bodrum] [data-a=pub]'); await p.waitForFunction(() => /gizlendi/.test(document.querySelector('#cmsg')?.textContent || ''));
  ok(dialogs.length === 1 && /gizlenecek/.test(dialogs[0]) && /\d+ yer, \d+ yemek, 1 işletme gizlenecek/.test(dialogs[0]) && /SİLİNMEZ/.test(dialogs[0]), `hide confirmation: ${dialogs[0]}`);
  ok(db.sehir_ayarlari.find((r) => r.sehir === 'bodrum')?.yayinda === false, 'hidden flag saved');
  ok(await p.locator('.adm[data-id=bodrum] [data-a=pub][aria-pressed=false]').count() === 1, 'button shows Gizli');
  await p.screenshot({ path: `${process.env.SHOTS || '/tmp'}/admin-cities.png`, fullPage: true }).catch(() => {});
  // hidden city is not offered in admin forms, and its businesses are not listed
  await p.goto(base + '#/admin/edit/new'); await p.waitForSelector('#f-sehir');
  ok(!(await options(p, '#f-sehir')).includes('bodrum'), 'new business form: hidden city offered');
  await p.goto(base + '#/admin'); await p.waitForSelector('.adm'); ok(!/Bodrum Tur/.test(await p.textContent('main')), 'businesses of a hidden city are not listed');
  // and the app (same browser) no longer lists it
  await p.goto(base + '#/'); await p.waitForSelector('#city-select');
  ok(!(await options(p, '#city-select')).includes('bodrum'), 'app: hidden city still in the city picker');
  // show again: everything comes back
  await p.goto(base + '#/admin/cities'); await p.waitForSelector('#clist .adm');
  dialogs.length = 0;
  await p.click('.adm[data-id=bodrum] [data-a=pub]'); await p.waitForFunction(() => /yayına alındı/.test(document.querySelector('#cmsg')?.textContent || ''));
  ok(dialogs.length === 0, 'publishing needs no confirmation');
  await p.goto(base + '#/'); await p.waitForSelector('#city-select');
  ok((await options(p, '#city-select')).includes('bodrum'), 'app: city comes back when published again');
  // the last published city cannot be hidden
  await p.goto(base + '#/admin/cities'); await p.waitForSelector('#clist .adm');
  for (const id of ['istanbul', 'cappadocia', 'bodrum', 'izmir', 'alanya']) { await p.click(`.adm[data-id=${id}] [data-a=pub]`); await p.waitForFunction((i) => document.querySelector(`.adm[data-id=${i}] [data-a=pub][aria-pressed=false]`), id); }
  ok(await p.locator('.adm[data-id=antalya] [data-a=pub]').isDisabled(), 'last published city cannot be hidden');
  ok(!GONE.test(await p.textContent('main')), 'city management (after changes): removed city visible');
  await noOverflow(p, 'city management after changes');
  ok(errs.length === 0, `city management: console errors ${errs.slice(0, 2)}`);
}
{ // non-admin cannot write: the save failure is shown, nothing changes
  db.sehir_ayarlari = [];
  const ctx = await browser.newContext({ viewport: view, locale: 'tr' }); await mock(ctx, { admin: true });
  await ctx.unroute('**/*.supabase.co/**');
  await ctx.route('**/*.supabase.co/**', (r) => { const u = r.request().url(); const m = r.request().method(); const j = (b, s = 200) => r.fulfill({ status: s, contentType: 'application/json', body: JSON.stringify(b) }); if (/rpc\/ben_admin/.test(u)) return j(true); if (m === 'POST') return j({ message: 'rls' }, 403); return j([]); });
  const { p } = await open(ctx, '#/admin/cities', { admin: true }); await p.waitForSelector('#clist .adm');
  await p.click('.adm[data-id=istanbul] [data-a=down]'); await p.waitForFunction(() => /Kaydedilemedi/.test(document.querySelector('#cmsg')?.textContent || ''));
  ok(true, 'failure message shown');
  await ctx.close();
}

await browser.close(); server.close();
if (problems.length) { console.error('CITIES CHECK FAILED:\n- ' + problems.join('\n- ')); process.exit(1); }
console.log('cities OK');
