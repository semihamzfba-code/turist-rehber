// Smoke + layout test at 360px: every screen in every language must render without console errors,
// without horizontal overflow, and without text smaller than 12px. Usage: node scripts/check-mobile.mjs [dir]
// Set SHOTS=<dir> to also save screenshots.
import { createRequire } from 'node:module';
import path from 'node:path';
import { serve } from './serve.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const dir = process.argv[2] || 'public';
const shots = process.env.SHOTS;
const LANGS = ['en', 'de', 'ru', 'tr'];
const ROUTES = ['', 'places', 'place/kaleici', 'place/aspendos', 'map', 'map?place=perge', 'routes', 'route/old-town-walk', 'route/ancient-cities-day', 'route/three-days', 'route/five-days', 'route/family', 'route/budget', 'route/nature', 'place/kas', 'place/tunektepe', 'more', 'practical', 'phrases', 'food', 'season', 'culture', 'safety', 'currency', 'tips', 'emergency', 'transport', 'search', 'mine', 'nearby', 'settings', 'add-business', 'premium', 'privacy', 'terms', 'contact', 'map?mine=1', 'nope'];
const MIN_FONT = 12;
// One entry per non-default city, with a real place id and route id read from its own data.
import fs from 'node:fs';
const cityList = JSON.parse(fs.readFileSync(path.join(dir, 'data', 'cities.json'), 'utf8')).cities;
const CITIES = cityList.map((c) => {
  const d = (f) => JSON.parse(fs.readFileSync(path.join(dir, 'data', c.id, f), 'utf8'));
  return { id: c.id, place: d('places.json')[0].id, route: d('routes.json')[0].id };
});


const server = await serve(dir, 0);
const base = `http://localhost:${server.address().port}/`;
const browser = await chromium.launch();
const problems = [];
let checked = 0;

for (const lang of LANGS) {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, locale: lang, serviceWorkers: 'block' });
  await ctx.addInitScript((l) => { try { localStorage.setItem('lang', l); } catch {} }, lang);
  // Map tiles come from the internet; keep the test hermetic.
  await ctx.route(/tile\.openstreetmap\.org/, (r) => r.abort());
  // Fake rates (test-only numbers, not real) so the converter can be exercised hermetically.
  let rateMode = 'ok';
  await ctx.route(/open\.er-api\.com/, (r) => (rateMode === 'ok'
    ? r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ result: 'success', base_code: 'EUR', time_last_update_unix: 1700000000, rates: { EUR: 1, TRY: 10, USD: 2, GBP: 0.5, RUB: 100 } }) })
    : r.abort()));
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/tile\.openstreetmap|ERR_FAILED/.test(m.text())) errors.push(m.text()); });
  for (const r of ROUTES) {
    const where = `${lang} #/${r}`;
    errors.length = 0;
    await page.goto(`${base}#/${r}`);
    await page.waitForSelector('main h1', { timeout: 5000 }).catch(() => problems.push(`${where}: no h1 rendered`));
    await page.waitForTimeout(150);
    const res = await page.evaluate((minFont) => {
      const de = document.documentElement;
      const small = [];
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let n; (n = walker.nextNode());) {
        if (!n.textContent.trim()) continue;
        const el = n.parentElement;
        if (el.closest('.leaflet-container, .sr, script, style')) continue;
        const cs = getComputedStyle(el);
        if (cs.visibility === 'hidden' || cs.display === 'none') continue;
        const fs = parseFloat(cs.fontSize);
        if (fs < minFont) small.push(`${el.tagName.toLowerCase()}(${fs}px): ${n.textContent.trim().slice(0, 30)}`);
      }
      const wide = [...document.querySelectorAll('main *, header *, nav *')].filter((e) => {
        if (e.closest('.leaflet-container')) return false;
        const b = e.getBoundingClientRect();
        return b.width > 0 && (b.right > innerWidth + 1 || b.left < -1);
      }).slice(0, 3).map((e) => e.tagName.toLowerCase() + '.' + e.className);
      // Basic screen-reader audit: names for controls, labels for fields, alt on images, one h1, document language.
      const name = (e) => (e.getAttribute('aria-label') || e.getAttribute('aria-labelledby') || e.textContent || e.getAttribute('title') || e.value || '').trim();
      const a11y = [];
      for (const e of document.querySelectorAll('main a, main button, header a, nav a, header button')) {
        if (e.closest('.leaflet-container')) continue;
        if (!name(e) && !e.querySelector('img[alt]:not([alt=""])')) a11y.push(`no name: ${e.tagName.toLowerCase()} ${e.className}`);
      }
      for (const e of document.querySelectorAll('main input:not([type=hidden]), main select, main textarea, header select')) {
        const labelled = e.getAttribute('aria-label') || e.getAttribute('aria-labelledby') || (e.id && document.querySelector(`label[for="${e.id}"]`)) || e.closest('label');
        if (!labelled) a11y.push(`unlabelled field: ${e.tagName.toLowerCase()}#${e.id}`);
      }
      for (const e of document.querySelectorAll('main img')) if (!e.hasAttribute('alt')) a11y.push('img without alt');
      if (document.querySelectorAll('main h1').length > 1) a11y.push('more than one h1');
      if (!de.lang) a11y.push('no html lang');
      return { overflow: de.scrollWidth - de.clientWidth, small, wide, a11y, h1: document.querySelector('main h1')?.textContent };
    }, MIN_FONT);
    if (r !== 'nope' && !res.h1) problems.push(`${where}: missing h1`);
    if (res.overflow > 0) problems.push(`${where}: horizontal overflow ${res.overflow}px`);
    if (res.wide.length) problems.push(`${where}: elements outside viewport: ${res.wide.join(', ')}`);
    if (res.a11y.length) problems.push(`${where}: accessibility: ${res.a11y.slice(0, 3).join(' | ')}`);
    if (res.small.length) problems.push(`${where}: text under ${MIN_FONT}px: ${res.small.slice(0, 3).join(' | ')}`);
    for (const e of errors) problems.push(`${where}: console error: ${e}`);
    if (shots) await page.screenshot({ path: path.join(shots, `${lang}-${r.replace(/[/?=]/g, '_') || 'home'}.png`) });
    checked++;
  }
  // Phrase overlay opens and closes
  await page.goto(`${base}#/phrases`);
  await page.waitForSelector('.phrase button');
  await page.click('.phrase button');
  if (!(await page.$('.overlay'))) problems.push(`${lang}: phrase overlay did not open`);
  await page.keyboard.press('Escape');
  if (await page.$('.overlay')) problems.push(`${lang}: phrase overlay did not close`);
  // Currency converter: online conversion, then offline with saved rates
  await page.goto(`${base}#/currency`);
  await page.fill('#cur-amount', '10');
  await page.selectOption('#cur-from', 'EUR');
  await page.selectOption('#cur-to', 'TRY');
  await page.waitForFunction(() => /1[\s.,\u00a0\u202f]*00/.test(document.querySelector('#cur-big')?.textContent ?? ''), null, { timeout: 15000 })
    .catch(() => problems.push(`${lang}: currency result not shown`));
  // quick amounts calculate at once; the result sits above the input and stays in view when the page scrolls
  await page.click('[data-q="50"]');
  if (!/5[\s.,\u00a0\u202f]*00/.test(await page.textContent('#cur-big'))) problems.push(`${lang}: quick amount 50 not converted: ${await page.textContent('#cur-big')}`);
  const geo = await page.evaluate(() => { window.scrollBy(0, 400); const c = document.getElementById('cur-card').getBoundingClientRect(); return { top: c.top, above: c.bottom <= document.getElementById('cur-amount').getBoundingClientRect().top || window.scrollY > 0, bigPx: parseFloat(getComputedStyle(document.getElementById('cur-big')).fontSize) }; });
  if (geo.top < 0 || geo.top > 120) problems.push(`${lang}: currency result not kept in view while scrolling (top ${geo.top})`);
  if (geo.bigPx < 30) problems.push(`${lang}: currency result too small (${geo.bigPx}px)`);
  rateMode = 'fail';
  await page.goto(`${base}#/emergency`);
  await page.goto(`${base}#/currency`);
  await page.waitForFunction(() => document.querySelector('#cur-status')?.textContent.length > 0 && document.querySelector('#cur-refresh')?.disabled === false, null, { timeout: 15000 })
    .catch(() => problems.push(`${lang}: currency offline state not reached`));
  if (!((await page.textContent('#cur-big')).trim() !== '–')) problems.push(`${lang}: no saved-rate conversion while offline`);
  // Tip calculator
  await page.goto(`${base}#/tips`);
  await page.fill('#tip-bill', '200');
  await page.fill('#tip-people', '4');
  if (!/55/.test(await page.textContent('#tip-out'))) problems.push(`${lang}: tip calculator wrong`);
  // Search
  await page.goto(`${base}#/search`);
  await page.fill('#q', 'kaleici');
  if (!(await page.$('#results a[href="#/place/kaleici"]'))) problems.push(`${lang}: search found nothing for kaleici`);
  // Favourites and my route, then map polyline
  await page.goto(`${base}#/place/perge`);
  await page.click('#fav-btn');
  await page.click('#route-btn');
  await page.goto(`${base}#/place/kaleici`);
  await page.click('#route-btn');
  await page.goto(`${base}#/mine`);
  await page.waitForSelector('ol.stops li');
  if ((await page.locator('ol.stops li').count()) !== 2) problems.push(`${lang}: my route should have 2 stops`);
  await page.click('button[data-act="down"]:not([disabled])');
  await page.goto(`${base}#/map?mine=1`);
  await page.waitForSelector('path.leaflet-interactive', { timeout: 5000 }).catch(() => problems.push(`${lang}: my route polyline missing`));
  // Nearby works without location permission (geolocation is not granted in the test context)
  await page.goto(`${base}#/nearby`);
  await page.waitForSelector('#list a');
  if ((await page.locator('#list a').count()) < 5) problems.push(`${lang}: nearby list too short`);
  await page.selectOption('#origin-select', 'perge');
  if ((await page.locator('#list a').first().textContent()).length === 0) problems.push(`${lang}: nearby list empty after picking origin`);
  await page.click('#loc-btn');
  await page.waitForFunction(() => (document.querySelector('#loc-status')?.textContent.length ?? 0) > 0, null, { timeout: 15000 })
    .catch(() => problems.push(`${lang}: no message after location request`));
  // Business form: preview updates, name is required, copy works; send link hidden while the number is a placeholder
  await page.goto(`${base}#/add-business`);
  await page.fill('#biz-name', 'Test Cafe');
  await page.selectOption('#biz-type', 'hotel');
  if (!/Business name: Test Cafe/.test(await page.inputValue('#biz-preview')) || !/hotel/.test(await page.inputValue('#biz-preview'))) problems.push(`${lang}: business preview not updated`);
  if (await page.$('#biz-send')) problems.push(`${lang}: WhatsApp send link shown although the number is a placeholder`);
  await page.fill('#biz-name', '');
  await page.click('#biz-copy');
  if (await page.locator('#biz-err').isHidden()) problems.push(`${lang}: empty business name was not rejected`);
  // Sponsored placement (test-only fake flag on a copy of the data): label shown, listed first; affiliate link only when https
  await page.route(/data\/antalya\/places\.json/, async (route) => {
    const res = await route.fetch();
    const list = await res.json();
    const k = list.find((x) => x.id === 'perge');
    k.one_cikan = true; k.one_cikan_bitis = '2999-12-31'; k.ortaklik_linki = 'https://partner.example/book';
    await route.fulfill({ response: res, json: list });
  });
  await page.goto(`${base}#/places`);
  await page.reload(); // data files are cached per page load
  await page.waitForSelector('.badge.sponsor');
  if ((await page.locator('a.card').first().getAttribute('href')) !== '#/place/perge') problems.push(`${lang}: sponsored place not listed first`);
  await page.goto(`${base}#/place/perge`);
  await page.waitForSelector('.badge.sponsor');
  if (!(await page.$('a[rel~="sponsored"][href="https://partner.example/book"]'))) problems.push(`${lang}: partner link missing`);
  await page.unroute(/data\/antalya\/places\.json/);
  await page.reload();
  // Legal pages are complete in every language and have no unresolved placeholders
  for (const doc of ['privacy', 'terms']) {
    await page.goto(`${base}#/${doc}`);
    await page.waitForSelector('main section h2');
    const txt = await page.textContent('main');
    if (/\{(controller|email)\}/.test(txt)) problems.push(`${lang}: ${doc} shows raw placeholder`);
    if ((await page.locator('main section').count()) < 6) problems.push(`${lang}: ${doc} has too few sections`);
  }
  // Leaflet map got markers and the self-hosted vector basemap (canvas tiles, no raster fallback note)
  await page.goto(`${base}#/map`);
  await page.waitForSelector('.leaflet-marker-icon', { timeout: 5000 }).catch(() => problems.push(`${lang}: map markers missing`));
  await page.waitForSelector('#map canvas', { timeout: 10000, state: 'attached' }).catch(() => problems.push(`${lang}: vector basemap canvas missing`));
  if (!(await page.locator('#map-note').isHidden())) problems.push(`${lang}: map fell back to raster tiles`);
  // App shell (Capacitor) emulation: bundled map is read from memory, offline-download card is hidden, no service worker
  if (lang === 'en') {
    const native = await ctx.newPage();
    await native.addInitScript(() => { window.Capacitor = { isNativePlatform: () => true }; });
    native.on('pageerror', (e) => problems.push(`native shell: ${e}`));
    await native.goto(`${base}#/map`);
    await native.waitForSelector('#map canvas', { timeout: 15000, state: 'attached' }).catch(() => problems.push('native shell: bundled map did not render'));
    if (await native.locator('#om-btn').isVisible()) problems.push('native shell: offline map card should be hidden');
    await native.close();
  }
  // Every city: the selected city drives home, places, a place, a route, map, season and the shared cards
  for (const c of CITIES) {
    const cp = await ctx.newPage();
    await cp.addInitScript((id) => { try { localStorage.setItem('city', id); } catch {} }, c.id);
    const cerr = [];
    cp.on('pageerror', (e) => cerr.push(String(e)));
    cp.on('console', (m) => { if (m.type() === 'error' && !/tile\.openstreetmap|ERR_FAILED/.test(m.text())) cerr.push(m.text()); });
    for (const r of ['', 'places', `place/${c.place}`, `route/${c.route}`, 'routes', 'map', 'season', 'food', 'culture', 'safety', 'practical', 'transport', 'emergency', 'phrases', 'mine']) {
      const where = `${lang} [${c.id}] #/${r}`;
      cerr.length = 0;
      await cp.goto(`${base}#/${r}`);
      await cp.waitForSelector('main h1', { timeout: 5000 }).catch(() => problems.push(`${where}: no h1 rendered`));
      await cp.waitForTimeout(100);
      const o = await cp.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      if (o > 0) problems.push(`${where}: horizontal overflow ${o}px`);
      if (r === '' || r === 'places') {
        // place cards show the first sentence of the summary: a stub like "6" means a sentence was cut at an ordinal
        const stubs = await cp.evaluate(() => [...document.querySelectorAll('a.card:not(.tile)')].map((a) => a.querySelector('p')?.textContent.trim()).filter((x) => x !== undefined && x.length < 15));
        if (stubs.length) problems.push(`${where}: card text too short: ${stubs.slice(0, 3).join(' | ')}`);
      }
      if (cerr.length) problems.push(`${where}: console errors: ${cerr.slice(0, 2).join(' | ')}`);
      checked++;
    }
    await cp.close();
  }
  // Display settings: dark theme and large text apply, persist across reload and keep layout intact
  const baseFont = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize));
  await page.goto(`${base}#/settings`);
  await page.check('input[name="theme"][value="dark"]');
  await page.check('input[name="size"][value="xlarge"]');
  await page.reload();
  await page.waitForSelector('main h1');
  const st = await page.evaluate(() => ({ th: document.documentElement.dataset.themeResolved, sz: parseFloat(getComputedStyle(document.documentElement).fontSize), bg: getComputedStyle(document.body).backgroundColor, ow: document.documentElement.scrollWidth - document.documentElement.clientWidth }));
  if (st.th !== 'dark' || st.bg === 'rgb(246, 244, 238)') problems.push(`${lang}: dark theme not applied (${JSON.stringify(st)})`);
  if (!(st.sz > baseFont * 1.3)) problems.push(`${lang}: large text not applied`);
  for (const r of ['', 'places', 'phrases', 'more', 'settings']) {
    await page.goto(`${base}#/${r}`);
    await page.waitForSelector('main h1');
    const ow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (ow > 0) problems.push(`${lang} #/${r} (large text, dark): horizontal overflow ${ow}px`);
  }
  if (shots) await page.screenshot({ path: path.join(shots, `${lang}-dark-xlarge.png`) });
  await ctx.close();
}
// Navigation never shows a blank screen: a skeleton appears at once while slow data loads
{
  const c = await browser.newContext({ viewport: { width: 360, height: 740 }, locale: 'en', serviceWorkers: 'block' });
  await c.route(/\/data\/antalya\/places\.json/, async (r) => { await new Promise((x) => setTimeout(x, 1200)); r.continue(); });
  const pg = await c.newPage();
  await pg.goto(`${base}#/more`);
  await pg.waitForSelector('main h1');
  await pg.goto(`${base}#/places`);
  await pg.waitForTimeout(400);
  const sk = await pg.evaluate(() => ({ has: !!document.querySelector('main .skeleton'), h: document.getElementById('main').getBoundingClientRect().height, busy: document.querySelector('main .skeleton')?.getAttribute('aria-busy') }));
  if (!sk.has || sk.busy !== 'true' || sk.h < 200) problems.push(`skeleton missing while loading (${JSON.stringify(sk)})`);
  await pg.waitForSelector('main h1', { timeout: 6000 });
  if (await pg.evaluate(() => !!document.querySelector('main .skeleton'))) problems.push('skeleton still shown after the page loaded');
  checked++;
  await c.close();
}
// First launch: the language follows the phone (tr/en/de/ru, else English); Chrome auto-translate is switched off
for (const [locale, want] of [['tr-TR', 'tr'], ['de-AT', 'de'], ['ru-RU', 'ru'], ['en-GB', 'en'], ['fr-FR', 'en']]) {
  const c = await browser.newContext({ viewport: { width: 360, height: 740 }, locale, serviceWorkers: 'block' });
  const pg = await c.newPage();
  await pg.goto(base);
  await pg.waitForSelector('main h1');
  const st = await pg.evaluate(() => ({ lang: document.documentElement.lang, sel: document.getElementById('lang-select').value, tr: document.documentElement.getAttribute('translate'), meta: document.querySelector('meta[name="google"]')?.content, opts: [...document.querySelectorAll('#lang-select option')].map((o) => o.textContent.replace(/^\S+\s/, '')).join(',') }));
  if (st.lang !== want || st.sel !== want) problems.push(`first launch ${locale}: expected ${want}, got lang=${st.lang} select=${st.sel}`);
  if (st.tr !== 'no' || st.meta !== 'notranslate') problems.push(`first launch ${locale}: auto-translate is not switched off`);
  if (st.opts !== 'English,Deutsch,Русский,Türkçe') problems.push(`language menu names: ${st.opts}`);
  checked++;
  await c.close();
}
await browser.close();
server.close();
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
console.log(`mobile OK (${checked} screens at 360px)`);
