// User-flow test at 360px in all four languages: search, favourites, route + share link, currency, tips, phrases (speak + show),
// emergency, WhatsApp reservation text, call/directions links; then offline + Supabase-down on the built app (service worker).
// Usage: node scripts/check-flows.mjs   (needs `npm run build` for the offline part: dist/)
import { createRequire } from 'node:module';
import fs from 'node:fs';
import { serve } from './serve.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const problems = [];
const ok = (c, m) => { if (!c) problems.push(m); };
const BIZ = [{ id: '11111111-1111-1111-1111-111111111111', tur: 'restoran', ad: 'Test Lokantası', sehir: 'antalya', aktif: true, sira: 1, aciklama: { tr: 'Açıklama' }, whatsapp: '905000000000', telefon: '+905001112233', lat: 36.88, lng: 30.7, fotograflar: [] }];
const RES = { en: [/Hello, I would like to reserve/, /Anna/], de: [/Guten Tag, ich möchte/, /Anna/], ru: [/Здравствуйте! Хочу забронировать/, /Anna/], tr: [/Merhaba, Test Lokantası için/, /Anna/] };

const mockNet = async (ctx, { supa = true } = {}) => {
  await ctx.route(/open-meteo\.com/, (r) => r.fulfill({ json: r.request().url().includes('marine') ? { current: {} } : { current: { temperature_2m: 20, weather_code: 0, wind_speed_10m: 5 }, daily: { temperature_2m_max: [24], temperature_2m_min: [15], uv_index_max: [5] } } }));
  await ctx.route(/open\.er-api\.com/, (r) => r.fulfill({ json: { result: 'success', base_code: 'EUR', time_last_update_unix: 1796774400, rates: { EUR: 1, USD: 1.16, TRY: 42.5, GBP: 0.75, RUB: 80 } } }));
  await ctx.route(/supabase\.co/, (r) => (!supa ? r.abort() : r.request().url().includes('/rest/v1/isletmeler') ? r.fulfill({ json: BIZ }) : r.fulfill({ status: 404, body: '{}' })));
};

const server = await serve('public', 0);
const base = `http://localhost:${server.address().port}/`;
const browser = await chromium.launch();

for (const lang of ['en', 'de', 'ru', 'tr']) {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, locale: lang, serviceWorkers: 'block', permissions: ['clipboard-read', 'clipboard-write'] });
  await ctx.addInitScript(() => {
    window.__spoken = [];
    window.SpeechSynthesisUtterance = function (t) { this.text = t; };
    Object.defineProperty(window, 'speechSynthesis', { value: { getVoices: () => [{ lang: 'tr-TR' }], cancel() {}, speak(u) { window.__spoken.push([u.text, u.lang]); } }, configurable: true });
  });
  await mockNet(ctx);
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
  const L = (m) => `${lang}: ${m}`;

  // search from the home hero
  await p.goto(base + '#/'); await p.waitForSelector('#hero-q');
  await p.fill('#hero-q', 'hadrian'); await p.press('#hero-q', 'Enter'); await p.waitForSelector('#results a.card');
  ok(await p.locator('#results a.card[href="#/place/hadrian-gate"]').count() === 1, L('search finds Hadrian gate'));
  // favourite + route + share link
  await p.goto(base + '#/place/kaleici'); await p.waitForSelector('#fav-btn');
  await p.click('#fav-btn'); await p.click('#route-btn');
  ok(await p.getAttribute('#fav-btn', 'aria-pressed') === 'true' && await p.getAttribute('#route-btn', 'aria-pressed') === 'true', L('fav/route toggled'));
  ok(/destination=36\.\d+,30\.\d+/.test(await p.getAttribute('a.btn[href*="google.com/maps/dir"]', 'href')), L('directions link has coordinates'));
  await p.goto(base + '#/mine'); await p.waitForSelector('#share-route');
  await p.click('#share-route');
  const shared = await p.evaluate(() => navigator.clipboard.readText()).catch(() => '');
  ok(/#\/mine\?r=kaleici/.test(shared), L('share link copied: ' + shared));
  const c2 = await browser.newContext({ viewport: { width: 360, height: 740 }, locale: lang, serviceWorkers: 'block' }); await mockNet(c2);
  const p2 = await c2.newPage(); await p2.goto(shared); await p2.waitForSelector('#imp');
  await p2.click('#imp'); await p2.waitForSelector('ol.stops');
  await p2.waitForTimeout(300); ok(await p2.locator('ol.stops li').count() === 1, L('shared route imported ' + p2.url() + ' n=' + await p2.locator('ol.stops li').count())); await c2.close();
  // currency
  await p.goto(base + '#/currency'); await p.waitForSelector('#cur-result .rout');
  await p.click('[data-amt="500"]'); await p.waitForTimeout(100);
  ok(/\d/.test(await p.textContent('#cur-result .rout')), L('currency result'));
  await p.fill('#cur-amount', '50'); ok((await p.textContent('#cur-result .rin')).includes('50'), L('currency recalculates while typing'));
  // tips
  await p.goto(base + '#/tips'); await p.waitForSelector('#tip-bill');
  await p.fill('#tip-bill', '1000'); await p.waitForTimeout(100);
  ok(/\d/.test(await p.textContent('#tip-out')), L('tip result'));
  // phrases: speak + show
  await p.goto(base + '#/phrases'); await p.waitForSelector('.say');
  await p.click('.say >> nth=0');
  const spoken = await p.evaluate(() => window.__spoken);
  ok(spoken.length === 1 && spoken[0][1] === 'tr-TR' && spoken[0][0].length > 1, L('phrase spoken in tr-TR'));
  await p.click('.show >> nth=0'); await p.waitForSelector('.overlay .big');
  ok((await p.textContent('.overlay .big')).trim().length > 1, L('phrase overlay shows Turkish')); await p.keyboard.press('Escape');
  // emergency
  await p.goto(base + '#/emergency'); await p.waitForSelector('a.sos');
  ok(await p.getAttribute('a.sos', 'href') === 'tel:112', L('112 link'));
  // reservation message + call + directions
  await p.goto(base + '#/biz/11111111-1111-1111-1111-111111111111'); await p.waitForSelector('#res-open');
  ok(await p.getAttribute('#b-call', 'href') === 'tel:+905001112233', L('call link'));
  ok(/destination=36\.88,30\.7/.test(await p.getAttribute('#b-dir', 'href')), L('business directions link'));
  await p.click('#res-open'); await p.fill('#rf-name', 'Anna');
  const tr = await p.inputValue('#rf-tr'); const href = decodeURIComponent(await p.getAttribute('#rf-send', 'href'));
  ok(/Merhaba, Test Lokantası için/.test(tr) && /Anna/.test(tr) && /2 kişilik/.test(tr), L('Turkish message: ' + tr));
  for (const re of RES[lang]) ok(re.test(href), L('WhatsApp text matches ' + re));
  ok(lang === 'tr' || (await p.inputValue('#rf-own')).length > 20, L('own-language message present'));
  ok(href.indexOf('Merhaba') < (lang === 'tr' ? 1e9 : href.indexOf(RES[lang][0].source.slice(0, 6).replace(/\\/g, ''))) || lang === 'tr', L('Turkish part comes first'));
  ok(errs.length === 0, L('console errors: ' + errs.join(' | ')));
  await ctx.close();
}

// offline + Supabase down, on the built app with its service worker
if (fs.existsSync('dist/index.html')) {
  const s2 = await serve('dist', 0); const b2 = `http://localhost:${s2.address().port}/`;
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, locale: 'en' });
  await mockNet(ctx);
  const p = await ctx.newPage();
  await p.goto(b2 + '#/restaurants'); await p.waitForSelector('.pcard.biz');           // saves the partner list
  await p.goto(b2 + '#/places'); await p.waitForSelector('.pcard');
  await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForTimeout(2500);  // precache finishes
  await ctx.setOffline(true);
  await p.goto(b2 + '#/restaurants'); await p.reload();
  await p.waitForSelector('.pcard.biz', { timeout: 8000 }).catch(() => ok(false, 'offline: saved partners not shown'));
  for (const h of ['', 'places', 'phrases', 'emergency', 'currency']) { await p.goto(b2 + '#/' + h); await p.waitForSelector('main h1, .hero2', { timeout: 6000 }).catch(() => ok(false, `offline: #/${h} did not render`)); }
  await ctx.close(); s2.close();
} else console.log('dist/ missing: offline part skipped');

await browser.close(); server.close();
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
console.log('flows OK');
