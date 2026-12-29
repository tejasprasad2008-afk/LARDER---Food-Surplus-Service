// Dresses the Larder mascot in drag: node video/make-drag-cat.mjs
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const cat = `data:image/png;base64,${readFileSync(here('../client/public/mascot/cat-1.png')).toString('base64')}`;

const O = '#4a2412'; // outline
const HAIR = '#ffd75e';
const HAIR_D = '#e9ae2f';
const HAIR_L = '#fff0ab';

// Overlay is drawn on a coarse grid and scaled up, so it matches the 8-bit sprite.
const hairBack = `
<g stroke="${O}" stroke-width="5" fill="${HAIR}">
  <path d="M124 62 C52 58 14 108 20 168 C24 196 -8 206 2 236 C10 262 44 266 70 250 C92 236 76 214 70 196 L180 196 C172 214 158 238 180 252 C208 268 244 260 248 234 C254 206 222 196 228 168 C236 108 196 58 124 62 Z"/>
</g>
<g fill="none" stroke="${HAIR_D}" stroke-width="6" stroke-linecap="round">
  <path d="M40 140 C28 180 52 190 24 224 M52 176 C46 204 66 214 50 244 M208 140 C222 180 196 190 224 224 M198 176 C204 204 184 214 202 246"/>
</g>`;

const hairFront = `
<g stroke="${O}" stroke-width="4" fill="${HAIR}">
  <path d="M60 128 C56 90 92 74 128 80 C112 106 88 118 60 128 Z"/>
  <path d="M112 80 C160 72 200 92 196 134 C172 118 136 112 112 80 Z"/>
</g>
<g fill="none" stroke="${HAIR_L}" stroke-width="5" stroke-linecap="round">
  <path d="M74 106 C88 92 102 88 114 87 M134 90 C154 90 172 100 182 112"/>
</g>`;

const eye = (x, y, flip) => `
<g transform="translate(${x} ${y}) scale(${flip} 1)">
  <path d="M-17 -8 C-10 -24 12 -24 20 -10 C8 -16 -6 -15 -17 -8 Z" fill="#b14fd8"/>
  <path d="M-15 -10 C-6 -18 8 -18 16 -9" fill="none" stroke="#1d0d08" stroke-width="4"/>
  <path d="M14 -10 L27 -20 M10 -14 L19 -27 M16 -5 L29 -9" stroke="#1d0d08" stroke-width="3.5" stroke-linecap="round"/>
</g>`;

const face = `
${eye(72, 155, -1)}${eye(122, 159, 1)}
<ellipse cx="52" cy="176" rx="13" ry="8" fill="#ff5d8f" opacity=".6"/>
<ellipse cx="142" cy="183" rx="13" ry="8" fill="#ff5d8f" opacity=".6"/>
<g transform="translate(-27 -2)">
  <path d="M110 180 C114 175 118 176 121 179 C124 176 129 175 133 180 C128 190 115 190 110 180 Z" fill="#e2123f" stroke="#7a0620" stroke-width="2"/>
  <path d="M111 180 C117 183 126 183 132 180" fill="none" stroke="#7a0620" stroke-width="2"/>
</g>
<circle cx="116" cy="186" r="4.5" fill="#2a1208"/>`;

// Heel: pointed pink pump with a stiletto, under each front paw.
const heel = (x, flip) => `
<g transform="translate(${x} 284) scale(${flip} 1)" stroke="#7a0a44" stroke-width="3.5" stroke-linejoin="round">
  <path d="M-20 -2 C-6 8 10 6 20 -4 C30 2 42 14 46 24 C34 30 14 27 4 20 C-4 16 -12 14 -16 16 Z" fill="#ff2f92"/>
  <path d="M-18 4 L-13 38 L-7 38 L-6 15 Z" fill="#ff2f92"/>
  <path d="M8 10 C16 14 26 17 36 20" fill="none" stroke="#ff9ac8" stroke-width="3"/>
</g>`;

const nails = (x, dir) =>
  [0, 1, 2]
    .map(
      (i) =>
        `<path d="M${x + i * 12} 280 q5 -4 10 0 l${dir * 2 - 1} 11 q-3 6 -6 0 Z" fill="#e2123f" stroke="#7a0620" stroke-width="2"/>`
    )
    .join('');

const svg = (inner) =>
  `data:image/svg+xml;base64,${Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="330" height="344" viewBox="-42 -8 330 344">${inner}</svg>`
  ).toString('base64')}`;

const layers = [
  svg(`<g transform="translate(-10 4)">${hairBack}</g>`),
  svg(`<image href="${cat}" width="247" height="306"/>`),
  svg(
    `<g transform="translate(-18 22)">${hairFront}</g>` +
      face +
      heel(80, -1) +
      heel(170, 1) +
      nails(83, 0) +
      nails(136, 1)
  ),
];

const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage();
const png = await page.evaluate(
  async ({ sources }) => {
    const [w, h, pixel, out] = [330, 344, 2, 6];
    const small = Object.assign(document.createElement('canvas'), {
      width: w / pixel,
      height: h / pixel,
    });
    const ctx = small.getContext('2d');
    for (const src of sources) {
      const img = new Image();
      img.src = src;
      await img.decode();
      ctx.drawImage(img, 0, 0, small.width, small.height);
    }
    const big = Object.assign(document.createElement('canvas'), {
      width: (w * out) / 2,
      height: (h * out) / 2,
    });
    const b = big.getContext('2d');
    b.imageSmoothingEnabled = false;
    b.drawImage(small, 0, 0, big.width, big.height);
    return big.toDataURL('image/png').split(',')[1];
  },
  { sources: layers }
);
await browser.close();
const { writeFileSync } = await import('node:fs');
writeFileSync(here('./assets/cat-drag.png'), Buffer.from(png, 'base64'));
