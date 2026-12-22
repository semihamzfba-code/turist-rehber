/* public/icon.svg dosyasından PNG simgeleri üretir (Playwright gerekir). */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const b = await chromium.launch();
for (const n of [192, 512]) {
  const p = await b.newPage({ viewport: { width: n, height: n } });
  await p.setContent(`<style>body{margin:0}svg{display:block;width:${n}px;height:${n}px}</style>${readFileSync('public/icon.svg', 'utf8')}`);
  await p.screenshot({ path: `public/icon-${n}.png` });
}
await b.close();
