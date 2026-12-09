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
    if (u.includes('/rpc/yer_puan_ozeti')) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([
      { yer_id: 'kaleici', adet: 23, genel: 4.6, manzara: 4.8, deger: null, temizlik: 4.1, ulasim: 4.4, sakin: null },
      { yer_id: 'perge', adet: 7, genel: 3.9, manzara: 4.0, deger: 3.2, temizlik: 3.9, ulasim: 3.0, sakin: 4.5 },
      { yer_id: 'aspendos', adet: 2, genel: null, manzara: null, deger: null, temizlik: null, ulasim: null, sakin: null }]) });
    if (u.includes('/rest/v1/puanlar')) return r.request().method() === 'POST' ? r.fulfill({ status: 201, body: '' }) : r.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
    if (u.includes('/rest/v1/etkinlikler')) { const d = new Date(); const iso = (x) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
      const day = (n) => { const x = new Date(); x.setDate(x.getDate() + n); return iso(x); };
      return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([
        { id: 'e1', ad: 'Test Konseri', sehir: 'antalya', mekan: 'Test Sahne', lat: 36.9, lng: 30.7, baslangic: iso(d), bitis: iso(d), saat: '21:00', kategori: 'konser', aciklama: { tr: 'Açıklama', en: 'English text' }, aktif: true, ornek: true, resmi_link: 'https://example.com/e1' },
        { id: 'e2', ad: 'Test Pazarı', sehir: 'antalya', mekan: null, baslangic: day(3), bitis: day(3), saat: null, kategori: 'pazar', aciklama: {}, aktif: true, ornek: false },
        { id: 'e3', ad: 'Uzak Festival', sehir: 'antalya', baslangic: day(400), bitis: day(401), kategori: 'festival', aciklama: {}, aktif: true },
        { id: 'e4', ad: 'İstanbul Sergisi', sehir: 'istanbul', baslangic: iso(d), bitis: iso(d), kategori: 'sergi', aciklama: {}, aktif: true }]) }); }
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
  { const txt = await p.locator('#rev').innerText();
    ok(/4,6/.test(txt) && /23/.test(txt), 'ratings: overall average + count shown'); ok(/4,8/.test(txt) && /4,1/.test(txt), 'ratings: per-heading averages shown');
    ok(!/Preis/.test(txt), 'ratings: no price/value heading for a free place'); ok(await p.locator('.rev-bar').count() === 3, 'ratings: only headings with >=5 ratings get a bar'); }
  ok(await p.locator('#rev-f').count() === 0 && await p.locator('#rev a[href="#/account"]').count() === 1, 'reviews: sign-in prompt when logged out');
  await p.goto(base + '#/places'); await p.waitForSelector('[data-rate="kaleici"]:not([hidden])', { timeout: 5000 }).catch(() => ok(false, 'reviews: card badge missing'));
  await p.goto(base + '#/place/perge'); await p.waitForSelector('#rev .rev');
  ok(/Preis/.test(await p.locator('#rev').innerText()) && await p.locator('.rev-bar').count() === 5, 'ratings: paid place shows all five bars');
  await p.goto(base + '#/places'); await p.waitForSelector('[data-sort="sakin"]');
  await p.click('[data-sort="sakin"]'); await p.waitForTimeout(200);
  ok(await p.locator('.plist .pcard').count() === 1 && /perge/.test(await p.locator('.plist .pcard').first().getAttribute('href')), 'places: calmest filter lists only places with >=5 ratings for it');
  await p.goto(base + '#/events'); await p.waitForSelector('.pcard');
  ok(await p.locator('.plist .pcard').count() === 2, 'events: this week shows 2 Antalya events (not far-future, not other city): ' + await p.locator('.plist .pcard').count());
  await p.click('[data-tab="today"]'); ok(await p.locator('.plist .pcard').count() === 1, 'events: today tab');
  await p.click('[data-tab="week"]'); await p.click('[data-cat="pazar"]'); ok(await p.locator('.plist .pcard').count() === 1, 'events: category filter');
  await p.click('[data-cat=""]'); await p.check('#ev-all'); ok(await p.locator('.plist .pcard').count() === 3, 'events: all cities');
  await p.goto(base + '#/event/e1'); await p.waitForSelector('#ev-ics');
  { const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#ev-ics')]); const txt = require('fs').readFileSync(await dl.path(), 'utf8');
    ok(/BEGIN:VEVENT/.test(txt) && /SUMMARY:Test Konseri/.test(txt) && /DTSTART:\d{8}T210000/.test(txt), 'events: ics content'); }
  ok(await p.locator('.badge.warn').count() >= 1, 'events: sample badge');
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
  for (const h of ['admin', 'admin/stats', 'admin/reviews', 'admin/edit/new', 'admin/events', 'admin/event/new']) { await p.goto(base + '#/' + h); await p.waitForTimeout(600); const txt = await p.locator('main').innerText(); ok(/yönetici listesinde değil/.test(txt), `non-admin ${h}: should see the denied message`); ok(!/\+ Yeni ekle|İstatistik|Kaydet/.test(txt), `non-admin ${h}: admin UI leaked`); }
  ok(!reqs.some((u) => /istatistik|genel_ozet|admin_puanlar|adminler|uye_indirimleri\?select=id,kod/.test(u)), 'non-admin: admin data was requested');
  await c2.close();
}
{
  // signed-in member: one-screen form, single Submit, at least one heading required, free place has no value row
  const c3 = await browser.newContext({ viewport: { width: 360, height: 740 }, locale: process.env.BIZ_LANG || 'en' });
  await c3.addInitScript(() => localStorage.setItem('sb.session.v1', JSON.stringify({ access_token: 'x.y.z', refresh_token: 'r', expires_at: 4102444800, user: { id: 'u1', email: 'biri@example.com' } })));
  const p = await c3.newPage(); let posted = null; const bad = [];
  p.on('pageerror', (e) => bad.push(e.message));
  await p.route('**/*.supabase.co/**', (r) => { const u = r.request().url(); const m = r.request().method();
    if (u.includes('/rpc/yer_puan_ozeti')) return r.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
    if (u.includes('/rest/v1/puanlar') && m === 'POST') { posted = r.request().postDataJSON(); return r.fulfill({ status: 201, body: '' }); }
    return r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }); });
  await p.goto(base + '#/place/kaleici'); await p.waitForSelector('#rev-f');
  ok(await p.locator('#rev-f .rev-row').count() === 4, 'rate form: free place shows 4 headings (no price/value)');
  await p.click('#rev-f button[type=submit]'); ok(/at least one/i.test(await p.textContent('#rev-m')), 'rate form: needs at least one heading');
  await p.click('.star-btn[data-c="manzara"][data-v="5"]'); await p.click('.star-btn[data-c="sakin"][data-v="3"]');
  await p.click('#rev-f button[type=submit]'); await p.waitForTimeout(300);
  ok(posted && posted.yer_id === 'kaleici' && posted.manzara === 5 && posted.sakin === 3 && posted.temizlik === null && !('yorum' in posted), 'rate form: payload ' + JSON.stringify(posted));
  ok(/Thank you/.test(await p.textContent('#rev-m')), 'rate form: thanks message');
  ok(await p.locator('#rev textarea').count() === 0, 'rate form: no text comment field');
  await p.goto(base + '#/place/perge'); await p.waitForSelector('#rev-f'); ok(await p.locator('#rev-f .rev-row').count() === 5, 'rate form: paid place shows 5 headings');
  const w = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); ok(w <= 0, 'rate form: horizontal overflow ' + w);
  ok(bad.length === 0, 'rate form errors: ' + bad.join('|'));
  await c3.close();
}
{
  // admin: event list + add form posts the right body
  const c4 = await browser.newContext({ viewport: { width: 360, height: 740 }, locale: 'tr' });
  await c4.addInitScript(() => localStorage.setItem('sb.session.v1', JSON.stringify({ access_token: 'x.y.z', refresh_token: 'r', expires_at: 4102444800, user: { id: 'a1', email: 'admin@example.com' } })));
  const p = await c4.newPage(); let posted = null; const bad = [];
  p.on('pageerror', (e) => bad.push(e.message));
  await p.route('**/*.supabase.co/**', (r) => { const u = r.request().url(); const m = r.request().method();
    if (u.includes('/rpc/ben_admin')) return r.fulfill({ status: 200, contentType: 'application/json', body: 'true' });
    if (u.includes('/rest/v1/etkinlikler') && m === 'POST') { posted = r.request().postDataJSON(); return r.fulfill({ status: 201, body: '' }); }
    if (u.includes('/rest/v1/etkinlikler')) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([{ id: 'x1', ad: 'Örnek konser', sehir: 'antalya', baslangic: '2099-07-01', bitis: '2099-07-01', kategori: 'konser', aktif: false, ornek: true }]) });
    return r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }); });
  await p.goto(base + '#/admin/events'); await p.waitForSelector('.adm');
  ok(/ÖRNEK/.test(await p.locator('.adm').innerText()), 'admin events: sample marked');
  await p.goto(base + '#/admin/event/new'); await p.waitForSelector('#ef');
  await p.click('#ef button[type=submit]'); ok(/gerekli/.test(await p.textContent('#e-msg')), 'admin events: name required');
  await p.fill('#e-ad', 'Deneme Festivali'); await p.fill('#e-bas', '2027-05-01'); await p.fill('#e-res', 'http://x.com'); await p.click('#ef button[type=submit]');
  ok(/https/.test(await p.textContent('#e-msg')), 'admin events: https link required');
  await p.fill('#e-res', 'https://example.com/f'); await p.selectOption('#e-kat', 'festival'); await p.click('details summary'); await p.fill('#e-d-en', 'Hello'); await p.fill('#e-d-ar', 'مرحبا'); await p.click('#ef button[type=submit]'); await p.waitForTimeout(400);
  ok(posted && posted.ad === 'Deneme Festivali' && posted.bitis === '2027-05-01' && posted.kategori === 'festival' && posted.aciklama.en === 'Hello' && posted.aciklama.ar === 'مرحبا' && posted.resmi_link === 'https://example.com/f' && posted.aktif === true, 'admin events: payload ' + JSON.stringify(posted));
  const w = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); ok(w <= 0, 'admin events: overflow ' + w);
  ok(bad.length === 0, 'admin events errors ' + bad.join('|'));
  await c4.close();
}
await browser.close(); server.close();
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
console.log('biz OK');
