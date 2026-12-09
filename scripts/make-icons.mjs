// Renders public/icons/icon.svg to PNG sizes with Playwright (dev-time only; PNGs are committed).
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../public/icons');
const svg = readFileSync(path.join(dir, 'icon.svg'), 'utf8').replace('<svg ', '<svg width="100%" height="100%" ');

const browser = await chromium.launch();
const page = await browser.newPage();
for (const [name, size, pad] of [['icon-192.png', 192, 0], ['icon-512.png', 512, 0], ['icon-maskable-512.png', 512, 0.12]]) {
  await page.setViewportSize({ width: size, height: size });
  const inner = Math.round(size * (1 - pad * 2));
  const html = `<body style="margin:0;background:#0b6e8a;display:grid;place-items:center;width:${size}px;height:${size}px"><div style="width:${inner}px;height:${inner}px">${svg}</div></body>`;
  await page.setContent(html);
  await page.screenshot({ path: path.join(dir, name) });
}
await browser.close();
console.log('icons written');
