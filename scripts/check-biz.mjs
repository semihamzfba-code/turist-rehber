// Phase 11 behaviour test with a mocked Supabase: partner lists, reservation message, discount login, admin gate,
// and "Supabase down" (the app must not crash). Usage: node scripts/check-biz.mjs [dir]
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

const BIZ = [
  { id: '11111111-1111-1111-1111-111111111111', tur: 'restoran', ad: 'Test Lokantası', sehir: 'antalya', semt: 'Kaleiçi', mutfak: 'Türk', fiyat_seviyesi: 2, aktif: true, one_cikan: true, sira: 1, aciklama: { tr: 'Türkçe açıklama', en: '' }, uye_indirimi: { tr: '%10 indirim' }, whatsapp: '905000000000', telefon: '+905000000000', lat: 36.88, lng: 30.7, fotograflar: [] },
  { id: '22222222-2222-2222-2222-222222222222', tur: 'tur', ad: 'Test Turu', sehir: 'antalya', sure: '8 saat', fiyat: 40, fiyat_para: 'EUR', fiyat_tarihi: '2026-12-01', aktif: true, sira: 2, aciklama: { tr: 'Tur açıklaması' }, whatsapp: '905000000000', kalkis_saatleri: '08:00', dahil: { tr: 'Öğle yemeği' }, fotograflar: [] },
];

async function page(ctx, { supa }) {
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
  await p.route('**/*.supabase.co/**', (r) => {
    const u = r.request().url();
    if (!supa) return r.abort();
    if (u.includes('/rest/v1/isletmeler')) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(BIZ) });
    if (u.includes('/rpc/yer_puanlari')) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([{ yer_id: 'kaleici', ortalama: 4.5, adet: 5 }]) });
    if (u.includes('/rest/v1/degerlendirmeler') || u.includes('/rest/v1/yorumlar')) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([{ puan: 5, yorum: 'Sehr schön hier', created_at: '2026-12-01T10:00:00Z' }]) });
    if (u.includes('/rest/v1/tiklamalar')) return r.fulfill({ status: 201, body: '' });
    return r.fulfill({ status: 404, contentType: 'application/json', body: '{}' });
  });
  return { p, errs };
}

const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, locale: 'de' });
{
  const { p, errs } = await page(ctx, { supa: true });
  await p.goto(base + '#/'); await p.waitForSelector('.hero2');
  await p.waitForSelector('.pcard.biz', { timeout: 5000 }).catch(() => ok(false, 'home: no partner cards'));
  ok((await p.locator('.hsec h2').allTextContents()).some((x) => /Restaurants/.test(x)), 'home: restaurants section missing');
  await p.goto(base + '#/restaurants'); await p.waitForSelector('.pcard.biz');
  ok(await p.locator('.badge.partner').count() >= 1, 'restaurants: partner badge missing');
  await p.click('.pcard.biz'); await p.waitForSelector('#res-open');
  ok(/Test Lokantası/.test(await p.textContent('h1')), 'detail: title');
  ok(await p.locator('a#b-dir').getAttribute('href').then((h) => /destination=36\.88,30\.7/.test(h)), 'detail: directions use coordinates');
  await p.click('#res-open'); await p.fill('#rf-name', 'Anna');
  const tr = await p.inputValue('#rf-tr'); const own = await p.inputValue('#rf-own');
  ok(/Merhaba/.test(tr) && /Anna/.test(tr), 'reservation: Turkish message'); ok(/Guten Tag/.test(own), 'reservation: German message');
  const href = await p.getAttribute('#rf-send', 'href');
  ok(href.startsWith('https://wa.me/905000000000?text='), 'reservation: wa.me link'); ok(decodeURIComponent(href).indexOf('Merhaba') < decodeURIComponent(href).indexOf('Guten Tag'), 'reservation: Turkish first');
  ok(/Anmelden|Rabattcode/.test(await p.textContent('#disc-box')), 'discount: sign-in prompt when logged out');
  await p.goto(base + '#/place/kaleici'); await p.waitForSelector('#rev .rev', { timeout: 5000 }).catch(() => ok(false, 'reviews: section missing'));
  ok(/4,5/.test(await p.locator('#rev').innerText()), 'reviews: average shown'); ok(/Sehr schön hier/.test(await p.locator('#rev').innerText()), 'reviews: approved comment shown');
  ok(await p.locator('#rev-f').count() === 0 && await p.locator('#rev a[href="#/account"]').count() === 1, 'reviews: sign-in prompt when logged out');
  await p.goto(base + '#/places'); await p.waitForSelector('[data-rate="kaleici"]:not([hidden])', { timeout: 5000 }).catch(() => ok(false, 'reviews: card badge missing'));
  await p.goto(base + '#/tours'); await p.waitForSelector('.pcard.biz');
  await p.goto(base + '#/admin'); await p.waitForSelector('h1');
  ok(/giriş yapın/i.test(await p.textContent('main')), 'admin: gate when signed out');
  await p.goto(base + '#/account'); await p.waitForSelector('#lf');
  ok(await p.locator('#lf-google').count() === 0, 'account: Google button hidden until enabled');
  ok(errs.length === 0, 'console errors with Supabase: ' + errs.join(' | '));
  await p.close();
}
{
  const { p, errs } = await page(ctx, { supa: false });
  for (const r of ['', 'restaurants', 'tours', 'account', 'admin', 'places']) {
    await p.goto(base + '#/' + r); await p.waitForTimeout(600);
    ok(await p.locator('main').innerText().then((x) => x.length > 20), `offline: ${r || 'home'} is empty`);
  }
  await p.goto(base + '#/place/kaleici'); await p.waitForSelector('h1'); await p.waitForTimeout(500);
  ok(await p.locator('#rev .rev').count() === 0, 'reviews: hidden when Supabase is down');
  await p.goto(base + '#/restaurants'); await p.waitForSelector('.pcard.biz', { timeout: 5000 }).catch(() => ok(false, 'offline: last saved partners not shown'));
  ok(await p.locator('.note').count() >= 1, 'offline: saved-list notice missing');
  ok(errs.length === 0, 'console errors with Supabase down: ' + errs.join(' | '));
  await p.close();
}
{
  // signed in but NOT an admin: no panel, no admin data requests
  const c2 = await browser.newContext({ viewport: { width: 360, height: 740 }, locale: 'tr' });
  await c2.addInitScript(() => localStorage.setItem('sb.session.v1', JSON.stringify({ access_token: 'x.y.z', refresh_token: 'r', expires_at: 4102444800, user: { id: 'u1', email: 'biri@example.com' } })));
  const p = await c2.newPage(); const reqs = [];
  await p.route('**/*.supabase.co/**', (r) => { const u = r.request().url(); reqs.push(u); if (u.includes('/rpc/ben_admin')) return r.fulfill({ status: 200, contentType: 'application/json', body: 'false' }); return r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }); });
  for (const h of ['admin', 'admin/stats', 'admin/reviews', 'admin/edit/new']) { await p.goto(base + '#/' + h); await p.waitForTimeout(600); const txt = await p.locator('main').innerText(); ok(/yönetici listesinde değil/.test(txt), `non-admin ${h}: should see the denied message`); ok(!/\+ Yeni ekle|İstatistik|Kaydet/.test(txt), `non-admin ${h}: admin UI leaked`); }
  ok(!reqs.some((u) => /istatistik|genel_ozet|adminler|degerlendirmeler\?select=id|uye_indirimleri\?select=id,kod/.test(u)), 'non-admin: admin data was requested');
  await c2.close();
}
await browser.close(); server.close();
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
console.log('biz OK');
