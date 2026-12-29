/**
 * Draws what a nautical chart has where there is nothing: the open sea at the left of the page, on a screen that is big
 * enough to have some. Lines of depth, soundings, a rose of the winds and a dorna, the boat of these rías. It is ink on
 * the same paper, and the styles say how faint.
 *
 * Usage: `node tools/pictures/draw-open-sea.ts`. It writes `apps/web/public/blueprint/open-sea.svg`, always the same.
 */
import { writeFile } from 'node:fs/promises';
import path from 'node:path';

const width = 400;
const height = 1200;
const output = path.join(import.meta.dirname, '../../apps/web/public/blueprint/open-sea.svg');

const round = (value: number) => Number(value.toFixed(1));
const line = (d: string, thick = 1.5) =>
  `<path d="${d}"${thick === 1.5 ? '' : ` stroke-width="${thick}"`}/>`;

/** A coast far away: every line of depth goes along the one before, and forgets it little by little. It has no end. */
function depth(index: number): string {
  const from = 372 - index * 62 - index * index * 3.2;
  const points = Array.from({ length: 41 }, (_, step) => {
    const y = (step / 40) * height;
    const bay = Math.sin(y / 168 + index * 0.34) * (26 - index * 2.4);
    const cove = Math.sin(y / 61 + index * 0.9) * (9 - index);
    return [round(from + bay + cove), round(y)] as const;
  });
  const [first, ...others] = points;
  if (!first) return '';
  // Each point is where the pencil turns, and it goes through the middle of two of them
  const turns = others.map(([x, y], step) => {
    const [nextX, nextY] = others[step + 1] ?? [x, y];
    return `Q${x} ${y} ${round((x + nextX) / 2)} ${round((y + nextY) / 2)}`;
  });
  return `<path d="M${first[0]} ${first[1]}${turns.join('')}" stroke="url(#far)" stroke-width="${index % 2 === 0 ? 1.5 : 1}"/>`;
}

/** The rose: a star of eight points, half of each one filled, as they were engraved. */
function rose(x: number, y: number, size: number): string {
  const at = (angle: number, far: number) =>
    `${round(x + Math.sin(angle) * far)} ${round(y - Math.cos(angle) * far)}`;
  const points = Array.from({ length: 8 }, (_, index) => {
    const angle = (index * Math.PI) / 4;
    const far = index % 2 === 0 ? size : size * 0.62;
    const near = size * (index % 2 === 0 ? 0.2 : 0.17);
    const [left, right] = [angle - Math.PI / 8, angle + Math.PI / 8];
    return [
      `<path d="M${at(angle, far)}L${at(left, near)}L${x} ${y}Z"/>`,
      `<path d="M${at(angle, far)}L${at(right, near)}L${x} ${y}Z" fill="#000"/>`,
    ].join('');
  });
  const marks = Array.from({ length: 32 }, (_, index) => {
    const angle = (index * Math.PI) / 16;
    return `M${at(angle, size * 0.8)}L${at(angle, size * (index % 4 === 0 ? 0.72 : 0.76))}`;
  });
  const north = `M${round(x - 5)} ${round(y - size - 9)}v-13l10 13v-13`;
  return [
    `<circle cx="${x}" cy="${y}" r="${round(size * 0.8)}"/>`,
    `<circle cx="${x}" cy="${y}" r="${round(size * 0.84)}" stroke-width="1"/>`,
    line(marks.join(''), 1),
    ...points,
    line(north, 2),
  ].join('');
}

/** A dorna with its sail up. Clinker built, with its bow a bit higher than what one expects. */
const dorna = (x: number, y: number) => `<g transform="translate(${x} ${y})">
${line('M-46 0C-30 20 26 22 50 -9C38 -3 -26 2 -46 0Z', 1.8)}
${line('M-40 5C-22 18 24 18 44 -3M-32 11C-16 19 20 18 36 5', 1)}
${line('M-2 1L4 -84', 1.8)}
${line('M-26 -70L32 -96C40 -62 40 -34 34 -8L-14 -6C-24 -26 -28 -48 -26 -70Z', 1.8)}
${line('M-24 -48C-4 -56 18 -62 38 -66M-20 -26C0 -32 20 -36 38 -36', 1)}
${line('M-70 24c9-6 17-6 25 0s17 6 25 0 17-6 25 0 17 6 25 0 17-6 25 0M-44 36c8-5 14-5 21 0s15 5 22 0 14-5 21 0', 1.2)}
</g>`;

/** The figures of a chart, made with a pen: there are no letters in a picture that is only ink. */
const figures: Readonly<Record<string, string>> = {
  0: 'M5 0C1 0 0 4 0 7s1 7 5 7 5-4 5-7-1-7-5-7Z',
  1: 'M2 3L6 0V14',
  2: 'M0 3C1-1 9-1 9 4c0 3-6 6-9 10h10',
  3: 'M0 1h9L4 6c7-1 7 8 0 8-2 0-4-1-4-3',
  4: 'M7 14V0L0 10h10',
  5: 'M9 0H2L1 6c8-3 10 8 2 8-2 0-3-1-3-2',
  6: 'M8 0C2 2 0 7 0 10c0 5 9 5 9 0 0-4-7-5-9-1',
  7: 'M0 0h9L3 14',
  8: 'M5 6C0 5 1 0 5 0s5 5 0 6c-6 1-6 8 0 8s6-7 0-8Z',
  9: 'M9 5c0 5-9 4-9 0s9-6 9 0c0 4-2 7-5 9',
};
const sounding = (value: number, x: number, y: number) =>
  String(value)
    .split('')
    .map(
      (figure, index) =>
        `<path d="${figures[figure] ?? ''}" transform="translate(${x + index * 13} ${y})" stroke-width="1.3"/>`,
    )
    .join('');

const soundings = [
  [18, 338, 96],
  [27, 268, 176],
  [64, 92, 118],
  [41, 196, 452],
  [23, 322, 520],
  [58, 118, 560],
  [35, 262, 640],
  [72, 40, 700],
  [19, 344, 762],
  [46, 184, 1010],
  [29, 288, 1080],
  [80, 60, 1120],
] as const;

const drawing = [
  ...Array.from({ length: 5 }, (_, index) => depth(index)),
  rose(196, 318, 84),
  dorna(214, 880),
  ...soundings.map(([value, x, y]) => sounding(value, x, y)),
].join('\n');

await writeFile(
  output,
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" fill="none" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
<linearGradient id="far" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${height}"><stop stop-opacity="0"/><stop offset=".2"/><stop offset=".8"/><stop offset="1" stop-opacity="0"/></linearGradient>
${drawing}
</svg>
`,
);
