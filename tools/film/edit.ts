/**
 * Puts the trailer together with Bloodshot: the shots one after another, the words, three phones, a
 * touch of colour and the music. What it writes is a project that anybody can open and change by hand.
 *
 * Usage: `mise run film:edit`, after `film:shoot` and `film:sound`. One by one: `BLOODSHOT=<its folder, built>
 * node tools/film/edit.ts [--tall] [--music <file>] [--project]`. With `--tall`, the one for phones. Without music it is a
 * silent film. With `--project` it only writes what Bloodshot would read, and no film is made.
 */
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parseArgs, promisify } from 'node:util';
import { inflateRawSync } from 'node:zlib';

import sharp from 'sharp';
import { z } from 'zod';

import { decodeStrokes } from '../../apps/web/src/blueprint/domain/strokes.ts';
import { shots } from './shots.ts';
import { tallShots, timelineOf } from './timeline.ts';

const run = promisify(execFile);
const {
  values: { tall: isTall, project: isOnlyProject, music },
} = parseArgs({
  options: {
    tall: { type: 'boolean', default: false },
    project: { type: 'boolean', default: false },
    music: { type: 'string' },
  },
});
const home = process.env['BLOODSHOT'] ?? '';
// Before anything is written: without it the film of the last time stayed there, and looked as if it were this one
if (!isOnlyProject && !existsSync(path.join(home, 'scripts/bloodshot'))) {
  console.error(
    `Bloodshot is not in '${home}'. Say in the variable BLOODSHOT where it is, built: docs/design/trailer.md`,
  );
  process.exit(1);
}
if (music && !existsSync(music)) {
  console.error(`${music} is not there. Run \`mise run film:sound\` first`);
  process.exit(1);
}
const folder = path.resolve('art/build/film');
const takes = isTall ? path.join(folder, 'tall') : folder;
const framesPerSecond = 30;
const [width, height] = isTall ? [1080, 1920] : [1920, 1080];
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

const media: Record<string, unknown> = {};
const clips: object[] = [];
const { cuts, end } = timelineOf(isTall ? tallShots : shots);
/** Every cut, in seconds, by the name of the shot that begins. */
const starts = new Map(cuts.map(({ name, at }) => [name, at]));
const startOf = (name: string) => starts.get(name);

/** Where a clip is on the timeline. Bloodshot counts in frames, and we do in seconds. */
const during = (from: number, to: number) => ({
  at: frames(from),
  in: 0,
  duration: frames(to) - frames(from),
});

/** A value that changes, softly, from one frame to another. */
const softly = (...keys: readonly (readonly [at: number, value: number])[]) =>
  keys.map(([at, value]) => ({ at, value, ease: 'smooth' }));

const night = '#0B1E5B';
const cobalt = '#15389B';
const lamp = '#FFC73A';
const shadow = { type: 'drop_shadow', radius: 30, dy: 5, tint: [0.01, 0.03, 0.16, 0.85] };

/** Bloodshot wants its rectangles in even pixels. */
const even = (value: number) => Math.round(value / 2) * 2;

const shapeSchema = z.object({
  streams: z.tuple([z.object({ width: z.number(), height: z.number() })]),
});

const onPhones = ['phone-home', 'phone-map', 'phone-jen'];

/**
 * One film with every shot after another, as they came out of the camera. Bloodshot takes 32 films at
 * once, and there are more shots than that: each one is a piece of this.
 */
async function placeShots(): Promise<void> {
  const onScreen = cuts.filter(({ name }) => !onPhones.includes(name));
  // A take with another shape would be stretched without a word. It happened with the one of Jen
  const shapes = await Promise.all(
    onScreen.map(async ({ name }) => {
      const asks = [
        '-v',
        'error',
        '-select_streams',
        'v:0',
        '-show_entries',
        'stream=width,height',
      ];
      const { stdout } = await run('ffprobe', [
        ...asks,
        '-of',
        'json',
        path.join(takes, `${name}.mp4`),
      ]);
      const { streams } = shapeSchema.parse(JSON.parse(stdout));
      return { name, ...streams[0] };
    }),
  );
  const wrong = shapes.filter((take) => take.width !== width || take.height !== height);
  if (wrong.length > 0) {
    throw new Error(`Another shape: ${wrong.map(({ name }) => name).join(', ')}. Film them again`);
  }
  const list = path.join(takes, 'reel.txt');
  await writeFile(
    list,
    onScreen
      .map(({ name, seconds }) => `file '${name}.mp4'\noutpoint ${String(seconds)}`)
      .join('\n'),
  );
  // Some takes are longer than what the cut wants of them, and a copy can only be cut where it was compressed
  const almostWithoutLoss = ['-c:v', 'libx264', '-crf', '10', '-preset', 'fast', '-an'];
  const reel = path.join(takes, 'reel.mp4');
  const input = ['-y', '-loglevel', 'error', '-f', 'concat', '-i', list];
  await run('ffmpeg', [...input, ...almostWithoutLoss, reel]);
  media['reel'] = path.relative(folder, reel);
  let from = 0;
  for (const { name, seconds, at } of onScreen) {
    const span = during(at, at + seconds);
    clips.push({ id: name, src: 'reel', track: 0, audio: false, ...span, in: from });
    from += span.duration;
  }
}

/** The sheet of the home page, as a blueprint: white lines on blue. It is what the phones lie on. */
async function drawSheet(): Promise<void> {
  const file = 'apps/web/public/blueprint/home.strokes';
  const { count, start, size, darkness, points } = decodeStrokes(
    inflateRawSync(await readFile(file)),
  );
  const lines = Array.from({ length: count }, (_, stroke) => {
    const from = (start[stroke] ?? 0) * 2;
    const own = points.subarray(from, from + (size[stroke] ?? 0) * 2);
    const light = 0.1 + (darkness[stroke] ?? 0) * 0.05;
    return `<polyline points="${own.join(' ')}" stroke-opacity="${light.toFixed(2)}"/>`;
  });
  const sheet = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="700 60 1300 731" width="${String(width)}" height="${String(height)}">
    <rect x="700" y="60" width="1300" height="731" fill="${cobalt}"/>
    <g fill="none" stroke="#dfe8ff" stroke-width="0.9">${lines.join('')}</g></svg>`;
  await sharp(Buffer.from(sheet)).png().toFile(path.join(folder, 'sheet.png'));
}

/** Three hands at once, one after another. */
async function placePhones(): Promise<void> {
  const at = startOf('phone-home');
  const seconds = cuts.find(({ name }) => name === 'phone-home')?.seconds ?? 0;
  if (at === undefined) return;
  await drawSheet();
  media['sheet'] = 'sheet.png';
  const span = during(at, at + seconds);
  const grows = softly([0, 1.02], [span.duration, 1.1]);
  const drifts = { scale_x: grows, scale_y: grows, anchor_x: width / 2, anchor_y: height / 2 };
  clips.push({ id: 'sheet', src: 'sheet', track: 0, transform: drifts, ...span });
  media['bezel'] = { type: 'solid', color: '#0A1130', radius: 62 };
  const [across, down] = [436, 944];
  for (const [index, name] of onPhones.entries()) {
    media[name] = `${name}.mp4`;
    const x = even(width / 2 - across / 2 + (index - 1) * 560);
    const y = even((height - down) / 2);
    const wait = index * 5;
    const comes = softly([wait, 1150], [wait + 13, 0]);
    const leans = (index - 1) * 3.2;
    const place = {
      ty: comes,
      rotation: softly([wait, leans * 3 + 5], [wait + 13, leans], [span.duration, leans * 0.4]),
      anchor_x: x + across / 2,
      anchor_y: y + down / 2,
    };
    const frame = 13;
    const bezel = [
      even(x - frame),
      even(y - frame),
      even(across + frame * 2),
      even(down + frame * 2),
    ] as const;
    const deep = { type: 'drop_shadow', radius: 44, dy: 26, tint: [0, 0.02, 0.12, 0.7] };
    clips.push({
      id: `${name}-bezel`,
      src: 'bezel',
      track: 1 + index * 2,
      rect: bezel,
      effects: [deep],
      transform: place,
      ...span,
    });
    const glass = {
      type: 'mask',
      shape: 'rounded_box',
      center_x: x + across / 2,
      center_y: y + down / 2,
      half_width: across / 2,
      half_height: down / 2,
      radius: 50,
      angle: 0,
      feather: 1,
      outer_feather: 1,
    };
    clips.push({
      id: name,
      src: name,
      track: 2 + index * 2,
      audio: false,
      rect: [x, y, across, down],
      effects: [glass],
      transform: place,
      ...span,
    });
  }
}

interface Words {
  readonly id: string;
  readonly text: string;
  /** In seconds. */
  readonly from: number;
  readonly to: number;
  readonly size: number;
  readonly font: keyof typeof fonts;
  /** The middle of the line, from the top. */
  readonly y: number;
  readonly track: number;
  /** How long the yellow line under them is, in pixels. */
  readonly line?: number;
  /** They stay until somebody else takes them away. */
  readonly stays?: boolean;
}

/** They come at once and big, on the beat, and settle. A blow, and not a caress. */
function placeWords({ id, text, from, to, size, font, y, track, line, stays }: Words): void {
  const span = during(from, to);
  const last = span.duration - 1;
  const middle = { anchor_x: width / 2, anchor_y: y };
  const lands = softly([0, 1.42], [5, 0.985], [9, 1], [last, 1.035]);
  const shows = stays
    ? softly([0, 0], [3, 1])
    : softly([0, 0], [3, 1], [Math.max(4, last - 4), 1], [last, 0]);
  const transform = { scale_x: lands, scale_y: lands, opacity: shows, ...middle };
  const tall = even(size * 1.36);
  media[id] = {
    type: 'text',
    text,
    size,
    font: fonts[font].file,
    color: '#FFFFFF',
    align: 'center',
  };
  const rect = [0, even(y - tall / 2), width, tall];
  clips.push({ id, src: id, track, rect, effects: [shadow], transform, ...span });
  if (line === undefined) return;
  // A line is drawn under them, as in the menu of the site
  const name = `${id}-line`;
  media[name] = {
    type: 'path',
    viewbox: [100, 10],
    stroke: lamp,
    stroke_width: (Math.max(size, 96) / line) * 6.4,
    commands: [
      ['M', 0.8, 5.4],
      ['C', 18, 3.4, 34, 6.6, 52, 5],
      ['C', 68, 3.7, 84, 4.4, 99.2, 5.8],
    ],
    trim_end: softly([5, 0], [17, 100]),
  };
  const place = [(width - line) / 2, y + size * 0.5, line, line / 10].map(even);
  clips.push({ id: name, src: name, track: track + 1, rect: place, transform, ...span });
}

/** A shade behind the words, so that they are read over anything. */
function placeShade(id: string, from: number, to: number, strength: string): void {
  media[id] = { type: 'gradient', angle: 90, from: `${night}10`, to: night + strength };
  const span = during(from, to);
  const last = span.duration - 1;
  const transform = { opacity: softly([0, 0], [4, 1], [last - 4, 1], [last, 0]) };
  clips.push({ id, src: id, track: 8, transform, ...span });
}

/** The words are the ones of the site: `description` and `lead` of the map. */
function placeTitles(): void {
  const scale = isTall ? 0.6 : 1;
  const said = [
    { shot: 'skim', first: 'Galicia', second: 'en miniatura.', sizes: [300, 168], line: 900 },
    {
      shot: 'speedboat',
      first: 'El mar,',
      second: 'lo que escribo.',
      sizes: [270, 168],
      line: 1020,
    },
    {
      shot: 'village',
      first: 'La tierra',
      second: 'cuenta quién soy.',
      sizes: [270, 168],
      line: 1180,
    },
    { shot: 'nightfall', first: 'Y lo que', second: 'se me ocurre.', sizes: [240, 178], line: 980 },
  ] as const;
  for (const { shot, first, second, sizes, line } of said) {
    const at = startOf(shot);
    const seconds = cuts.find(({ name }) => name === shot)?.seconds ?? 0;
    if (at === undefined) continue;
    const to = at + seconds;
    placeShade(`${shot}-shade`, at, to, '9C');
    const middle = height * (isTall ? 0.62 : 0.56);
    const [big, small] = [sizes[0] * scale, sizes[1] * scale];
    const words = { font: 'display', to } as const;
    placeWords({
      id: `${shot}-first`,
      text: first,
      from: at + 0.03,
      size: big,
      y: middle,
      track: 10,
      ...words,
    });
    placeWords({
      id: `${shot}-second`,
      text: second,
      from: at + 0.5,
      size: small,
      y: middle + big * 0.5 + small * 0.62,
      track: 12,
      line: line * scale,
      ...words,
    });
  }
  // Under the legs of the `p`, and not over them. The smaller the address is, the more room it leaves for its size
  const below = isTall ? 0.98 : 0.8;
  // They come when the camera has got far enough for the whole country to be under them
  const last = (startOf('farewell') ?? 0) + 4.4;
  const over = end;
  placeShade('end-shade', last + 1.4, over, '66');
  const address = { size: isTall ? 200 : 300, font: 'display', y: height * 0.36 } as const;
  placeWords({ id: 'address', text: 'bpaz.dev', from: last + 2, to: over, track: 10, ...address });
  const invitation = { size: isTall ? 62 : 74, font: 'body', line: isTall ? 560 : 660 } as const;
  const under = height * 0.36 + address.size * below;
  placeWords({
    id: 'invitation',
    text: 'Entra en mi mundo',
    from: last + 2.75,
    to: over,
    y: under,
    track: 12,
    ...invitation,
  });
}

/** The map gets some contrast and a bit of grain. The website stays as it is: its blue is its blue. */
function placeColour(): void {
  media['look'] = { type: 'adjustment' };
  const effects = [
    { type: 'grade', contrast: 1.09, saturation: 1.08, pivot: 0.2 },
    { type: 'film_grain', amount: 0.07, size: 1.4, seed: 7 },
  ];
  const isMap = (from: string, to: string | undefined, index: number) => {
    const at = startOf(from);
    const until = to === undefined ? end : startOf(to);
    if (at === undefined || until === undefined) return;
    clips.push({
      id: `look-${String(index)}`,
      src: 'look',
      track: 7,
      effects,
      ...during(at, until),
    });
  };
  isMap('skim', 'jen', 0);
  isMap('nightfall', undefined, 1);
  media['dark'] = { type: 'solid', color: '#000000' };
  const goodbye = during(end - 0.3, end);
  const transform = { opacity: softly([0, 0], [goodbye.duration - 2, 1]) };
  clips.push({ id: 'last-fade', src: 'dark', track: 16, transform, ...goodbye });
}

await bringFonts();
await placeShots();
await placePhones();
placeTitles();
placeColour();
if (music) media['music'] = path.relative(folder, path.resolve(music));

const project = path.join(folder, isTall ? 'tall.json' : 'trailer.json');
const markers = Object.fromEntries([...starts].map(([name, at]) => [name, frames(at)]));

/** The project, with the music as loud as it is told. */
async function write(gain: number): Promise<void> {
  const loud = { video: false, gain_db: gain };
  const played = music
    ? [{ id: 'music', src: 'music', track: 18, ...loud, ...during(0, end) }]
    : [];
  const canvas = { version: 1, rate: String(framesPerSecond), size: [width, height] };
  const whole = { ...canvas, media, markers, clips: [...clips, ...played] };
  await writeFile(project, `${JSON.stringify(whole, null, 2)}\n`);
}

await write(0);
console.warn(
  `${project}: ${String(clips.length)} clips, ${String(end)} seconds, ${music ?? 'silent'}`,
);

if (!isOnlyProject) {
  const bloodshot = async (...words: string[]) => {
    const { stdout } = await run('./scripts/bloodshot', words, { cwd: home, maxBuffer: 2 ** 26 });
    return stdout.trim();
  };
  if (music) {
    // As loud as what plays on the web, and never at the limit
    const loudness = await bloodshot('project', 'loudness', project, '--target', '-15');
    await write(z.object({ gain_db: z.number() }).parse(JSON.parse(loudness)).gain_db);
  }
  const master = path.join(takes, 'master.mp4');
  console.warn(await bloodshot('project', 'render', project, '-o', master, '--replace'));
}
