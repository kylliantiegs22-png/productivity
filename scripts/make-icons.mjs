// Renders the app icons (PNG) from an SVG using the pre-installed Playwright Chromium.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { mkdirSync } from 'node:fs';

const out = new URL('../public/icons/', import.meta.url).pathname;
mkdirSync(out, { recursive: true });

const svg = (pad) => `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FF4F9A"/><stop offset="1" stop-color="#FF9A4D"/></linearGradient>
    <radialGradient id="h" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#FF4F9A" stop-opacity="0.28"/><stop offset="1" stop-color="#FF4F9A" stop-opacity="0"/></radialGradient>
    <filter id="glow" filterUnits="userSpaceOnUse" x="-30" y="-30" width="84" height="84"><feGaussianBlur stdDeviation="0.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  </defs>
  <rect width="512" height="512" fill="#160B26"/>
  <circle cx="256" cy="256" r="220" fill="url(#h)"/>
  <g transform="translate(${pad} ${pad}) scale(${(512 - 2 * pad) / 24})" filter="url(#glow)">
    <path d="M13 2 4 14h7l-1 8 9-12h-7z" fill="none" stroke="url(#g)" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
</svg>`;

const browser = await chromium.launch();
const page = await browser.newPage();
const sizes = [
  ['icon-192.png', 192, 120],
  ['icon-512.png', 512, 120],
  ['apple-touch-icon.png', 180, 120],
  ['icon-512-maskable.png', 512, 150],
];
for (const [name, size, pad] of sizes) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>html,body{margin:0;background:#160B26}svg{width:${size}px;height:${size}px;display:block}</style>${svg(pad)}`);
  await page.screenshot({ path: out + name, omitBackground: false });
}
await browser.close();
console.log('icons written to', out);
