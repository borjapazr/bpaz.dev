/**
 * Says how loud everything is that is heard on the map, as it comes out of the speaker: each place by day, and some of
 * them at night and in bad weather, each thing that happens and the music of each scene. It fails when something is out of
 * what an ear takes for normal: a place that is not heard, or a goal that makes somebody jump.
 *
 * In LUFS, which is how the radio measures. A place goes under somebody who talks, music some nine over it, and a blow a
 * bit over the music. It takes the page as it is, with its mixer, so what is measured is what is heard.
 *
 * Usage: `pnpm preview:phone` in another terminal, and `pnpm measure:sound [http://localhost:3100] [names…]`
 */
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { chromium, type Page } from '@playwright/test';

import {
  type MomentId,
  type ScoreId,
  scoreIds,
} from '../../apps/web/src/world/domain/soundscape.ts';
import type { createSound, Sound } from '../../apps/web/src/world/sound/create-sound.ts';
import { placeIds } from '../../packages/contracts/src/index.ts';
import { listen, type Loudness } from '../sound/loudness.ts';
import { effects } from '../sound/orders.ts';

const [site = 'http://localhost:3100', ...asked] = process.argv.slice(2);
/** As many pages at once as they can be without one of them losing its time. */
const atOnce = 6;

/** What an ear takes for normal: all of it, and its loudest moment. */
interface Tone {
  readonly softest: number;
  readonly loudest: number;
  readonly blow: number;
}
const tones = {
  place: { softest: -39, loudest: -24, blow: -15 },
  // It is a storm because it is heard
  storm: { softest: -39, loudest: -22, blow: -14 },
  effect: { softest: -34, loudest: -16, blow: -14 },
  music: { softest: -27, loudest: -20, blow: -12.5 },
} as const satisfies Record<string, Tone>;
type Kind = keyof typeof tones;

interface Taped {
  readonly rate: number;
  readonly sound: string;
}
declare global {
  /* oxlint-disable no-var -- it is how a global is declared */
  /** What the page is told to do from here. */
  var tape: { record(seconds: number): Promise<Taped> };
  /** The mixer of the map, alone. */
  var mixer: Sound;
  /* oxlint-enable no-var */
}

/** It runs inside the page before anything of it, and listens at the door of the speaker. */
function putAnEar(): void {
  localStorage.setItem('entrance', 'seen');
  localStorage.setItem('visit', '["offered"]');
  localStorage.setItem('sound', 'on');
  let kept: Float32Array[] | null = null;
  let rate = 48_000;
  const heard = new WeakSet<BaseAudioContext>();
  // oxlint-disable-next-line typescript/unbound-method -- it is called with the node that it is asked of
  const connect = AudioNode.prototype.connect as (this: AudioNode, to: AudioNode) => AudioNode;
  Object.assign(AudioNode.prototype, {
    connect(this: AudioNode, to: AudioNode, ...rest: number[]) {
      const { context } = this;
      if (to === context.destination && context instanceof AudioContext && !heard.has(context)) {
        heard.add(context);
        ({ sampleRate: rate } = context);
        const ear = context.createScriptProcessor(4096, 2, 2);
        ear.addEventListener('audioprocess', ({ inputBuffer }) => {
          kept?.push(inputBuffer.getChannelData(0).slice(), inputBuffer.getChannelData(1).slice());
        });
        connect.call(this, ear);
        // Nobody asks an ear that goes nowhere. What comes out of this one is silence
        connect.call(ear, to);
      }
      return Reflect.apply(connect, this, [to, ...rest]);
    },
  });
  globalThis.tape = {
    async record(seconds) {
      kept = [];
      await new Promise((resolve) => {
        setTimeout(resolve, seconds * 1000);
      });
      const all = kept;
      kept = null;
      const length = all[0]?.length ?? 0;
      const both = new Int16Array(all.length * length);
      for (const [part, samples] of all.entries()) {
        const from = Math.floor(part / 2) * length * 2 + (part % 2);
        for (const [index, value] of samples.entries())
          both[from + index * 2] = Math.max(-1, Math.min(1, value)) * 32_767;
      }
      let letters = '';
      const bytes = new Uint8Array(both.buffer);
      for (let at = 0; at < bytes.length; at += 32_768)
        letters += String.fromCodePoint(...bytes.subarray(at, at + 32_768));
      return { rate, sound: btoa(letters) };
    },
  };
}

interface Take {
  readonly name: string;
  readonly kind: Kind;
  /** Leaves the page as it has to be, and says how long to listen. */
  readonly play: (page: Page) => Promise<Taped>;
}

/** A bird stops to breathe, and a cow for longer: what is measured in a moment of theirs is silence. */
const seconds = { place: 14, effect: 3.2, music: 24 } as const;
const inThePlace = (id: string, moment: string, weather: string): Take => ({
  name: [id || 'the whole', moment, weather].join(' '),
  kind: weather === 'storm' ? 'storm' : 'place',
  async play(page) {
    await page.goto(`${site}/es/world/${id}?moment=${moment}&weather=${weather}`);
    await page.locator('[data-state="complete"]').waitFor({ state: 'attached', timeout: 60_000 });
    // No page sounds before somebody presses something, and what is far comes with the camera
    await page.keyboard.press('Shift');
    // With five more pages at work what sounds may take a while to come, and what is measured is not how long it takes
    await page.waitForTimeout(1500);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(5000);
    return page.evaluate((time) => globalThis.tape.record(time), seconds.place);
  },
});
/** Where the code of the sound is. Only a page that has been in the map knows it. */
let code = '';
/** Something by itself, with the mixer of the map and nothing else around. */
async function hearAlone(
  page: Page,
  coming: MomentId | ScoreId,
  time: number,
  begin: () => Promise<void>,
): Promise<Taped> {
  if (!page.url().endsWith('/privacy')) await page.goto(`${site}/es/privacy`);
  await page.evaluate(
    async ({ from, what }) => {
      const module: { readonly createSound: typeof createSound } = await import(from);
      globalThis.mixer = module.createSound(new AudioContext());
      await globalThis.mixer.prepare(what);
    },
    { from: code, what: coming },
  );
  // It is turned up little by little
  await page.waitForTimeout(2600);
  await page.evaluate((what) => globalThis.mixer.prepare(what), coming);
  const [taped] = await Promise.all([
    page.evaluate((lasts) => globalThis.tape.record(lasts), time),
    begin(),
  ]);
  await page.evaluate(() => {
    globalThis.mixer.stop();
  });
  return taped;
}
const effect = (id: MomentId): Take => ({
  name: id,
  kind: 'effect',
  play: (page) =>
    hearAlone(page, id, seconds.effect, () =>
      page.evaluate((what) => {
        globalThis.mixer.once(what, { volume: 1, side: 0 }, 1);
      }, id),
    ),
});
const music = (id: ScoreId): Take => ({
  name: id,
  kind: 'music',
  play: (page) =>
    hearAlone(page, id, seconds.music, () =>
      page.evaluate(
        ({ what, lasts }) => {
          const { mixer } = globalThis;
          // The map says it some times a second, and a piece is not heard until it is open
          const say = () => {
            mixer.accompany({ score: { id: what, since: 0, from: null }, volume: 1 });
          };
          say();
          const saying = setInterval(say, 100);
          setTimeout(() => {
            clearInterval(saying);
          }, lasts * 1000);
        },
        { what: id, lasts: seconds.music - 0.5 },
      ),
    ),
});
const isEffect = (id: string): id is keyof typeof effects => id in effects;

const atNight = ['frades', 'santiago', 'vigo', 'coruna', 'fiesta', 'lp45', 'lighthouse'] as const;
const takes: Take[] = [
  ...placeIds.map((id) => inThePlace(id, 'midday', 'clear')),
  ...atNight.map((id) => inThePlace(id, 'night', 'clear')),
  inThePlace('', 'midday', 'clear'),
  inThePlace('', 'night', 'storm'),
  inThePlace('lighthouse', 'midday', 'storm'),
  inThePlace('lighthouse', 'midday', 'fog'),
  ...Object.keys(effects).filter(isEffect).map(effect),
  ...scoreIds.map(music),
];

/** Sixteen bits, two ears: what a program that measures understands. */
function asWave({ rate, sound }: Taped): Buffer {
  const body = Buffer.from(sound, 'base64');
  const head = Buffer.alloc(44);
  head.write('RIFF', 0);
  head.writeUInt32LE(36 + body.length, 4);
  head.write('WAVEfmt ', 8);
  head.writeUInt32LE(16, 16);
  head.writeUInt16LE(1, 20);
  head.writeUInt16LE(2, 22);
  head.writeUInt32LE(rate, 24);
  head.writeUInt32LE(rate * 4, 28);
  head.writeUInt16LE(4, 32);
  head.writeUInt16LE(16, 34);
  head.write('data', 36);
  head.writeUInt32LE(body.length, 40);
  return Buffer.concat([head, body]);
}

const folder = await mkdtemp(path.join(tmpdir(), 'bpaz-sound-'));
const browser = await chromium.launch({
  channel: 'chrome',
  args: [
    '--ignore-gpu-blocklist',
    '--enable-gpu',
    '--mute-audio',
    '--autoplay-policy=no-user-gesture-required',
  ],
});
const newPage = async () => {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  await context.addInitScript(putAnEar);
  return context.newPage();
};

// Going into the map once is enough to know where its mixer is
const scout = await newPage();
const [found] = await Promise.all([
  scout.waitForRequest(/\/create-sound-[^/]*\.js$/, { timeout: 90_000 }),
  inThePlace('', 'midday', 'clear').play(scout),
]);
code = found.url();
await scout.close();

const measured: { readonly name: string; readonly kind: Kind; readonly loud: Loudness }[] = [];
const queue = [...takes.entries()].filter(
  ([, { name }]) => asked.length === 0 || asked.some((one) => name.startsWith(one)),
);
await Promise.all(
  Array.from({ length: atOnce }, async () => {
    const page = await newPage();
    for (let next = queue.shift(); next; next = queue.shift()) {
      const [index, { name, kind, play }] = next;
      /* oxlint-disable no-await-in-loop -- one after another in each page, or they would be heard together */
      const file = path.join(folder, `${index}.wav`);
      await writeFile(file, asWave(await play(page)));
      const { loud } = await listen(['-i', file]);
      /* oxlint-enable no-await-in-loop */
      measured.push({ name, kind, loud });
    }
    await page.close();
  }),
);
await browser.close();
await rm(folder, { recursive: true });

const complaints: string[] = [];
for (const [kind, { softest, loudest, blow }] of Object.entries(tones)) {
  const all = measured
    .filter((one) => one.kind === kind)
    .toSorted((one, other) => other.loud.whole - one.loud.whole);
  console.log(`\n${kind}, from ${softest} to ${loudest} LUFS, and never over ${blow}`);
  for (const { name, loud } of all) {
    const isWrong = loud.whole < softest || loud.whole > loudest || loud.blow > blow;
    const said = `${name.padEnd(30)}${loud.whole.toFixed(1).padStart(7)}${loud.blow.toFixed(1).padStart(8)}`;
    if (isWrong) complaints.push(said);
    console.log(`  ${said}${isWrong ? '   OUT' : ''}`);
  }
}
console.log(
  complaints.length > 0
    ? `\nOUT OF TONE\n  ${complaints.join('\n  ')}`
    : '\nEverything is in its tone',
);
process.exitCode = complaints.length > 0 ? 1 : 0;
