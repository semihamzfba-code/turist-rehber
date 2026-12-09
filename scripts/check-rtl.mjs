// Arabic (RTL) check at 360px: dir attribute, no horizontal overflow, LTR map, back arrow flipped. SHOTS=<dir> saves screenshots.
import { createRequire } from 'node:module';
import { serve } from './serve.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const shots = process.env.SHOTS;
const server = await serve(process.argv[2] || 'public', 0);
const base = `http://localhost:${server.address().port}/`;
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, locale: 'ar', serviceWorkers: 'block' });
await ctx.addInitScript(() => { localStorage.setItem('lang', 'ar'); });
await ctx.route(/tile\.openstreetmap\.org/, (r) => r.abort());
await ctx.route(/supabase\.co/, (r) => r.fulfill({ json: [] }));
const page = await ctx.newPage();
const problems = [];
page.on('pageerror', (e) => problems.push(String(e)));
for (const r of ['', 'places', 'place/kaleici', 'map', 'phrases', 'food', 'now', 'hotel', 'menu', 'events', 'more', 'search', 'settings', 'tips']) {
  await page.goto(`${base}#/${r}`); await page.waitForSelector('main h1'); await page.waitForTimeout(200);
  const res = await page.evaluate(() => ({ dir: document.documentElement.dir, lang: document.documentElement.lang, over: document.documentElement.scrollWidth - innerWidth,
    back: (() => { const a = document.querySelector('.back .ic'); return a ? getComputedStyle(a).transform : null; })(),
    map: (() => { const m = document.querySelector('#map'); return m ? getComputedStyle(m).direction : null; })() }));
  if (res.dir !== 'rtl' || res.lang !== 'ar') problems.push(`${r}: dir/lang ${res.dir}/${res.lang}`);
  if (res.over > 0) problems.push(`${r}: horizontal overflow ${res.over}px`);
  if (res.back && res.back === 'none') problems.push(`${r}: back arrow not flipped`);
  if (res.map && res.map !== 'ltr') problems.push(`${r}: map not ltr`);
  if (shots) await page.screenshot({ path: `${shots}/${r.replace(/\W+/g, '_') || 'home'}.png` });
}
await browser.close(); server.close();
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
console.log('RTL OK');
