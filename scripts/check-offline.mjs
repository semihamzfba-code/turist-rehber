// Loads the built site, waits for the service worker, goes offline and checks that screens still render.
import { createRequire } from 'node:module';
import { serve } from './serve.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const server = await serve('dist', 0);
const base = `http://localhost:${server.address().port}/`;
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 360, height: 740 } });
const page = await ctx.newPage();
const problems = [];
await page.goto(base);
await page.waitForSelector('main h1');
await page.evaluate(() => navigator.serviceWorker.ready);
await page.reload(); // ensure the page is controlled by the worker
await page.waitForSelector('main h1');
await ctx.setOffline(true);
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
