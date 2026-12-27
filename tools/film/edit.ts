/**
 * Puts the trailer together with Bloodshot: the shots one after another, the words, a touch of colour and
 * the score. What it writes is a project that anybody can open and change by hand.
 *
 * Usage: `BLOODSHOT=<its folder, built> node tools/film/edit.ts`, after `shoot.ts` and `score.py`.
 */
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';

import { z } from 'zod';

import { shots } from './shots.ts';

const run = promisify(execFile);
const folder = path.resolve('art/build/film');
const framesPerSecond = 30;
const [width, height] = [1920, 1080];
const frames = (seconds: number) => Math.round(seconds * framesPerSecond);

/** The letters of the site. Bloodshot wants them still: one weight in each file. */
const fonts = {
  display: {
    from: 'piazzolla@5.3.1/latin-900-normal.ttf',
    file: 'fonts/piazzolla-900.ttf',
    sha256: '9850310e845038d9b48afab83cb106f2dc7f52115a8619f8fd3883ed28484ef4',
  },
  body: {
    from: 'bricolage-grotesque@5.3.2/latin-600-normal.ttf',
    file: 'fonts/bricolage-600.ttf',
    sha256: 'f2821546bdfeece584f0acb46bb2fd9af1096f2cf340b81e7dd628eede336f7f',
  },
} as const;

async function bringFonts(): Promise<void> {
  await mkdir(path.join(folder, 'fonts'), { recursive: true });
  await Promise.all(
    Object.values(fonts).map(async ({ from, file, sha256 }) => {
      const to = path.join(folder, file);
      if (!existsSync(to)) {
        const answer = await fetch(`https://cdn.jsdelivr.net/fontsource/fonts/${from}`);
        await writeFile(to, new Uint8Array(await answer.arrayBuffer()));
      }
      const found = createHash('sha256')
        .update(await readFile(to))
        .digest('hex');
      if (found !== sha256) throw new Error(`${file} is not the font that we know`);
    }),
  );
}

type Rect = readonly [x: number, y: number, width: number, height: number];

const media: Record<string, unknown> = {};
const clips: object[] = [];
/** Every cut, in seconds, by the name of the shot that begins. */
const starts = new Map<string, number>();

function startOf(name: string): number {
  const at = starts.get(name);
  if (at === undefined) throw new Error(`There is no shot called ${name}`);
  return at;
}

/** Where a clip is on the timeline. Bloodshot counts in frames, and we do in seconds. */
const during = (from: number, to: number) => ({
  at: frames(from),
  in: 0,
  duration: frames(to) - frames(from),
});

/** A value that changes, softly, from one frame to another. */
const softly = (...keys: readonly (readonly [at: number, value: number])[]) =>
  keys.map(([at, value]) => ({ at, value, ease: 'smooth' }));

function placeShots(): number {
  let at = 0;
  for (const { name, seconds } of shots) {
    starts.set(name, at);
    media[name] = `${name}.mp4`;
    clips.push({ id: name, src: name, track: 0, audio: false, ...during(at, at + seconds) });
    at += seconds;
  }
  return at;
}

const night = '#0B1E5B';
const lamp = '#FFC73A';
const shadow = { type: 'drop_shadow', radius: 26, dy: 4, tint: [0.02, 0.06, 0.25, 0.7] };

/** Bloodshot wants its rectangles in even pixels. */
const even = (value: number) => Math.round(value / 2) * 2;

interface Title {
  readonly id: string;
  readonly text: string;
  /** In seconds. */
  readonly from: number;
  readonly to: number;
  readonly size: number;
  readonly font: keyof typeof fonts;
  readonly rect: Rect;
  readonly align: 'left' | 'center';
  /** Two titles at once cannot share it. The line goes on the next one. */
  readonly track?: number;
  /** How long the line under the words is, in pixels. */
  readonly line?: number;
}

/** The words come letter by letter. */
function placeTitle(title: Title): void {
  const { id, text, from, to, size, font, rect, align, track = 4, line } = title;
  const span = during(from, to);
  const leaving = { opacity: softly([span.duration - 9, 1], [span.duration - 1, 0]) };
  const offset = softly([0, -0.45], [frames(0.8), 1]);
  const selector = { shape: 'ramp_up', end: 0.45, offset };
  const animator = { ty: size * 0.34, rotation: 5, opacity: 0, selector };
  const letters = { size, font: fonts[font].file, color: '#FFFFFF', align };
  media[id] = { type: 'text', text, ...letters, animator };
  clips.push({ id, src: id, track, rect, effects: [shadow], transform: leaving, ...span });
  if (line !== undefined) drawLine(title, line, { track: track + 1, transform: leaving, ...span });
}

/** A line is drawn under them, as in the menu of the site. */
function drawLine({ id, size, rect, align }: Title, length: number, clip: object): void {
  const [x, y, across, down] = rect;
  const name = `${id}-line`;
  media[name] = {
    type: 'path',
    viewbox: [100, 10],
    stroke: lamp,
    stroke_width: (Math.max(size, 96) / length) * 5.2,
    commands: [
      ['M', 0.8, 5.4],
      ['C', 18, 3.4, 34, 6.6, 52, 5],
      ['C', 68, 3.7, 84, 4.4, 99.2, 5.8],
    ],
    trim_end: softly([frames(0.45), 0], [frames(1.1), 100]),
  };
  const left = align === 'left' ? x : x + (across - length) / 2;
  const place = [left, y + down - size * 0.12, length, length / 10].map(even);
  clips.push({ id: name, src: name, rect: place, ...clip });
}

/** A shade behind the words, so that they are read over anything. */
function placeShade(id: string, from: number, to: number, isAbove = false): void {
  const [top, bottom] = isAbove ? ['C8', '00'] : ['00', 'B4'];
  media[id] = { type: 'gradient', angle: 90, from: night + top, to: night + bottom };
  const span = during(from, to);
  const last = span.duration - 1;
  const rect = isAbove ? [0, 0, width, 620] : [0, 560, width, height - 560];
  const transform = { opacity: softly([0, 0], [12, 1], [last - 9, 1], [last, 0]) };
  clips.push({ id, src: id, track: 3, rect, transform, ...span });
}

/** The words are the ones of the site: `description` and `lead` of the map. */
function placeWords(end: number): void {
  const said = [
    { shot: 'lighthouse', text: 'Galicia en miniatura.', seconds: 3.8, line: 1120 },
    { shot: 'borja', text: 'La tierra cuenta quién soy.', seconds: 2.9, line: 1390 },
    { shot: 'whale', text: 'El mar, lo que escribo.', seconds: 3.4, line: 1146 },
    { shot: 'lp45', text: 'Y lo que se me ocurre.', seconds: 2.9, line: 1130 },
  ];
  const below = { size: 116, font: 'display', rect: [120, 816, 1680, 156], align: 'left' } as const;
  for (const { shot, text, seconds, line } of said) {
    const from = startOf(shot) + 0.1;
    const to = from + seconds;
    placeShade(`${shot}-shade`, from, to);
    placeTitle({ id: `${shot}-words`, text, from, to, line, ...below });
  }
  const last = startOf('end');
  placeShade('end-shade', last + 1.5, end, true);
  const address = { size: 216, font: 'display', rect: [0, 96, width, 260] } as const;
  const invitation = { size: 60, font: 'body', rect: [0, 370, width, 90], line: 560 } as const;
  const middle = { to: end, align: 'center' } as const;
  placeTitle({ id: 'address', text: 'bpaz.dev', from: last + 2.5, ...middle, ...address });
  const words = { id: 'invitation', text: 'Entra en mi mundo', track: 6 };
  placeTitle({ ...words, from: last + 3, ...middle, ...invitation });
}

/** The map gets a bit of contrast. The website stays as it is: its blue is its blue. */
function placeColour(end: number): void {
  media['look'] = { type: 'adjustment' };
  const effects = [{ type: 'grade', contrast: 1.07, saturation: 1.06, pivot: 0.2 }];
  const day = during(startOf('lighthouse'), startOf('jen'));
  const evening = during(startOf('nightfall'), end);
  clips.push({ id: 'look-day', src: 'look', track: 2, effects, ...day });
  clips.push({ id: 'look-night', src: 'look', track: 2, effects, ...evening });
  media['dark'] = { type: 'solid', color: night };
  const span = during(end - 0.7, end);
  const transform = { opacity: softly([0, 0], [span.duration - 2, 1]) };
  clips.push({ id: 'goodbye', src: 'dark', track: 8, transform, ...span });
}

await bringFonts();
const end = placeShots();
placeWords(end);
placeColour(end);
media['score'] = 'score.wav';

const project = path.join(folder, 'trailer.json');
const markers = Object.fromEntries([...starts].map(([name, at]) => [name, frames(at)]));

/** The project, with the score as loud as it is told. */
async function write(gain: number): Promise<void> {
  const loud = { video: false, gain_db: gain };
  const music = { id: 'score', src: 'score', track: 9, ...loud, ...during(0, end) };
  const canvas = { version: 1, rate: String(framesPerSecond), size: [width, height] };
  const whole = { ...canvas, media, markers, clips: [...clips, music] };
  await writeFile(project, `${JSON.stringify(whole, null, 2)}\n`);
}

await write(0);
console.warn(`${project}: ${String(clips.length + 1)} clips, ${String(end)} seconds`);

const home = process.env['BLOODSHOT'];
if (home) {
  const bloodshot = async (...words: string[]) => {
    const { stdout } = await run('./scripts/bloodshot', words, { cwd: home, maxBuffer: 2 ** 26 });
    return stdout.trim();
  };
  // As loud as what plays on the web, and never at the limit
  const loudness = await bloodshot('project', 'loudness', project, '--target', '-16');
  await write(z.object({ gain_db: z.number() }).parse(JSON.parse(loudness)).gain_db);
  const master = path.join(folder, 'master.mp4');
  console.warn(await bloodshot('project', 'render', project, '-o', master, '--replace'));
}
