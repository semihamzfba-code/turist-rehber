// Loads the built site, waits for the service worker, goes offline and checks that screens still render.
import { createRequire } from 'node:module';
import { serve } from './serve.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const server = await serve('dist', 0);
const base = `http://localhost:${server.address().port}/`;
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 360, height: 740 } });
const problems = [];
await ctx.route(/tile\.openstreetmap\.org/, (r) => r.abort());
const page = await ctx.newPage();
await page.goto(base);
await page.waitForSelector('main h1');
await page.evaluate(() => navigator.serviceWorker.ready);
await page.reload(); // ensure the page is controlled by the worker
await page.waitForSelector('main h1');
// Save the offline map while online, so the basemap can be read from Cache Storage later.
await page.goto(`${base}#/map`);
await page.waitForSelector('#om-btn:not([disabled])');
await page.click('#om-btn');
await page.waitForFunction(() => /\d/.test(document.querySelector('#om-status')?.textContent ?? '') && document.querySelector('#om-progress')?.hidden, null, { timeout: 90000 })
  .catch(() => problems.push('offline map download did not finish'));
await page.waitForTimeout(1200);
await ctx.setOffline(true);
await page.goto(`${base}#/map`);
await page.reload();
await page.waitForSelector('#map canvas', { timeout: 15000, state: 'attached' }).catch(() => problems.push('offline: vector map did not render from the saved copy'));
if (!(await page.locator('#map-note').isHidden())) problems.push('offline: map fell back to raster tiles');
for (const r of ['', 'places', 'place/perge', 'routes', 'phrases', 'food', 'practical']) {
  await page.goto(`${base}#/${r}`);
  await page.reload();
  const ok = await page.waitForSelector('main h1', { timeout: 5000 }).then(() => true, () => false);
  if (!ok) problems.push(`offline: #/${r} did not render`);
}
await browser.close();
server.close();
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
console.log('offline OK');
