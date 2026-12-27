/**
 * Makes the banners of the README and the picture that shows when somebody shares a link: the
 * drawing of the website, with a brush stroke that lets the real map through.
 *
 * Usage: start the built website, then `pnpm banner [address]`
 */
import { readFile } from 'node:fs/promises';
import { inflateRawSync } from 'node:zlib';

import { chromium } from '@playwright/test';
import sharp from 'sharp';

import { sheet } from '../../apps/web/src/blueprint/domain/sheet.ts';
import { decodeStrokes } from '../../apps/web/src/blueprint/domain/strokes.ts';

interface Banner {
  readonly file: string;
  readonly theme: 'light' | 'dark';
  readonly width: number;
  readonly height: number;
  readonly title: string;
  readonly text: string;
  /** Sizes of the letters of the title and of the text, in pixels. */
  readonly letters: readonly [number, number];
  readonly jen: { readonly x: number; readonly y: number };
  /** Where the stroke starts and how much it is scaled, seen from the drawing of `brush`. */
  readonly stroke: { readonly x: number; readonly y: number; readonly scale: number };
  /** What part of the sheet shows, in its own units. */
  readonly shown: { readonly x: number; readonly y: number; readonly width: number };
}

const readme = {
  width: 1600,
  height: 620,
  title: 'There is\na country\ninside this\nwebsite',
  text: 'The land is who I am.\nThe sea is what I write.',
  letters: [84, 25],
  jen: { x: 384, y: 81 },
  stroke: { x: 0, y: 0, scale: 1 },
  shown: { x: 120, y: 175, width: 1800 },
} as const;

const banners: readonly Banner[] = [
  { ...readme, file: 'docs/media/banner-light.webp', theme: 'light' },
  { ...readme, file: 'docs/media/banner-dark.webp', theme: 'dark' },
  {
    file: 'apps/web/public/share.jpg',
    theme: 'light',
    width: 1200,
    height: 630,
    title: 'Borja\nPaz',
    text: 'Software architect\nand AI builder',
    letters: [132, 29],
    jen: { x: 296, y: 290 },
    stroke: { x: -62, y: 32, scale: 0.92 },
    shown: { x: 290, y: 175, width: 1440 },
  },
];

const brush =
  'M604 96C680 30 802 66 934 40C1098 8 1226 58 1362 34C1482 14 1560 40 1580 128C1598 214 1566 262 1584 352C1600 446 1560 548 1452 566C1330 588 1240 546 1104 572C966 598 868 552 752 578C654 598 590 552 582 470C574 398 606 356 586 276C570 208 560 142 604 96Z';

const strokes = decodeStrokes(
  inflateRawSync(await readFile('apps/web/public/blueprint/home.strokes')),
);
const drawing = Array.from({ length: strokes.count }, (_, index) => {
  const first = (strokes.start[index] ?? 0) * 2;
  const points = strokes.points.subarray(first, first + (strokes.size[index] ?? 0) * 2);
  return { darkness: strokes.darkness[index] ?? 0, points: [...points] };
});

/** The whole banner, as a page. It borrows the letters, the colours and Jen from the website. */
function pageOf({ width, height, title, text, letters, jen, stroke, shown }: Banner): string {
  const scale = width / shown.width;
  const place = `transform="translate(${stroke.x} ${stroke.y}) scale(${stroke.scale})"`;
  return `
    <style>
      body { position: relative; width: ${width}px; height: ${height}px; overflow: hidden; background: var(--paper) }
      body > * { position: absolute; inset: 0 }
      .veil { background: linear-gradient(90deg, var(--paper) 22%, transparent 48%) }
      .words { display: flex; flex-direction: column; justify-content: center; padding-inline-start: 64px; white-space: pre }
      .words h1 { margin: 0; font-size: ${letters[0]}px; line-height: 0.96 }
      .words p { margin: 26px 0 0 4px; color: var(--text); font: 500 ${letters[1]}px/1.4 var(--body) }
      .jen { inset: ${jen.y}px auto auto ${jen.x}px; width: 150px }
      .jen svg { width: 150px; height: auto; transform: scaleX(-1); filter: drop-shadow(2px 0 #fff) drop-shadow(-2px 0 #fff) drop-shadow(0 2px #fff) drop-shadow(0 -2px #fff) }
    </style>
    <canvas width="${width * 2}" height="${height * 2}" style="width: 100%; height: 100%"></canvas>
    <div class="veil"></div>
    <svg viewBox="0 0 ${width} ${height}">
      <defs>
        <filter id="dry" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.008 0.03" numOctaves="4" seed="8"/>
          <feDisplacementMap in="SourceGraphic" scale="26"/>
        </filter>
        <mask id="stroke" maskUnits="userSpaceOnUse" x="0" y="0" width="${width}" height="${height}">
          <path d="${brush}" ${place} fill="#fff" filter="url(#dry)"/>
        </mask>
      </defs>
      <image href="/blueprint/home-world.avif" x="${-shown.x * scale}" y="${-shown.y * scale}" width="${sheet.width * scale}" mask="url(#stroke)"/>
      <g ${place} fill="none">
        <path d="${brush}" stroke="var(--ink)" stroke-width="4.500" filter="url(#dry)"/>
        <g transform="translate(4 6) scale(0.997 0.993)">
          <path d="${brush}" stroke="#ffcd2e" stroke-width="3" filter="url(#dry)"/>
        </g>
      </g>
    </svg>
    <div class="words"><h1>${title}</h1><p>${text}</p></div>
    <div class="jen"></div>`;
}

const browser = await chromium.launch({ channel: 'chrome' });
for (const banner of banners) {
  const { file, theme, width, height, shown } = banner;
  const page = await browser.newPage({
    viewport: { width, height },
    colorScheme: theme,
    deviceScaleFactor: 2,
    bypassCSP: true,
    reducedMotion: 'reduce',
  });
  await page.goto(`${site()}/en/about`);
  await page.evaluate(
    async ({ html, lines, corner, scale }) => {
      const jen = document.querySelector('button[aria-label^="Jen"] svg');
      document.body.innerHTML = html;
      if (jen) document.querySelector('.jen')?.append(jen);
      const pen = document.querySelector('canvas')?.getContext('2d');
      if (!pen) return;
      pen.setTransform(scale, 0, 0, scale, -corner.x * scale, -corner.y * scale);
      pen.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--ink');
      pen.lineWidth = 1.05;
      for (const { darkness, points } of lines) {
        pen.globalAlpha = 0.16 + darkness * 0.075;
        pen.beginPath();
        for (let index = 0; index < points.length; index += 2) {
          pen.lineTo(points[index] ?? 0, points[index + 1] ?? 0);
        }
        pen.stroke();
      }
      await document.fonts.ready;
      await document.querySelector('image')?.decode();
    },
    { html: pageOf(banner), lines: drawing, corner: shown, scale: (width * 2) / shown.width },
  );
  await page.waitForTimeout(600);
  const picture = sharp(await page.screenshot());
  await (
    file.endsWith('.jpg')
      ? picture.resize(width).jpeg({ quality: 86, mozjpeg: true })
      : picture.webp({ quality: 82 })
  ).toFile(file);
  await page.close();
  console.warn(file);
}
await browser.close();

function site(): string {
  return process.argv[2] ?? 'http://localhost:3000';
}
