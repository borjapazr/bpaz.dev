import { writeFile } from 'node:fs/promises';

import { type BrowserContext, chromium, type Page } from '@playwright/test';
import sharp from 'sharp';

import type { Plan } from '../../apps/web/src/world/domain/life/brothers.ts';
import type { Lens, Whereabouts } from '../../apps/web/src/world/scene/camera/film-set.ts';
import type { CameraView } from '../../packages/map-data/src/index.ts';
import { type FilmRig, installRig, type Place, type Rig } from './rig.ts';

/** The clock of the page runs at this pace: the site believes that it goes as smoothly as it can. */
const stepsPerSecond = 60;

export interface Sky {
  readonly hour?: number;
  readonly weather?: 'clear' | 'rain' | 'fog' | 'storm';
  /** From one new moon, 0, to the next, 1. */
  readonly moon?: number;
}

/** What the page has while it is on the set. The camera is of `scene/camera/film-set.ts`, and the clock is ours. */
interface Exposure {
  readonly moments: number;
  /** How long each moment is, and what is left until the next frame, with the shutter closed. */
  readonly each: number;
  readonly rest: number;
  /** The same moments for the camera, in seconds of the shot. */
  readonly start: number;
  readonly step: number;
}

declare global {
  interface Window {
    filmSet: {
      look(view: CameraView): void;
      sky(choice: Sky): void;
      press(at: { x: number; y: number; z: number }): boolean;
      lens(lens: (() => Lens) | null): void;
      where(who: string): Whereabouts | null;
      brothers(plan: Plan): void;
    };
    filmClock: {
      hold(): void;
      rewind(): void;
      step(milliseconds: number): void;
      /** Leaves the shutter open while so many moments go by, and gives back the picture. */
      expose(exposure: Exposure): Promise<string>;
    };
    filmRig: FilmRig;
  }
}

export interface ExposedFrame {
  /** Its number in the shot. */
  readonly index: number;
  /** How fast the world goes: 1 is as fast as it is. */
  readonly pace: number;
  /** The part of the frame that the shutter is open for, and in how many moments. */
  readonly shutter: number;
  /** How much of its own way the camera does in the meantime. */
  readonly calm: number;
  readonly moments: number;
}

export interface FilmPage {
  readonly page: Page;
  /** From here on, time only goes by when somebody says so. */
  hold(): Promise<void>;
  /** So many seconds go by, all at once: nobody sees them. */
  wait(seconds: number): Promise<void>;
  /** The next frame. `pace` is how fast the world goes: 1 is as fast as it is. */
  frame(pace?: number): Promise<void>;
  /**
   * The next frame, with the shutter open: what moves leaves its trail, and so does the camera. Only the
   * map, without the page around it.
   */
  expose(path: string | null, frame: ExposedFrame): Promise<void>;
  /** Who holds the camera from now on. With null, the one of the site. */
  rig(rig: Rig | null, seconds: number): Promise<void>;
  /** Where each of them is, or null for who is not on the map. */
  whereAll(who: readonly string[]): Promise<readonly (Whereabouts | null)[]>;
  /** What Mauro and Borja do from now on. */
  brothers(plan: Plan): Promise<void>;
  /** From where they are being looked at, for who cares about that. */
  standAt(eye: Place): Promise<void>;
  look(view: CameraView): Promise<void>;
  sky(choice: Sky): Promise<void>;
  press(x: number, y: number, z: number): Promise<void>;
  /** The page as it is, or the parts of it that the camera goes through. As sharp as `sharper` says. */
  shoot(path: string, parts?: readonly Part[]): Promise<void>;
  close(): Promise<void>;
}

/** A part of the page: its middle, and how much of its width. All of them from 0 to 1. */
export interface Part {
  readonly x: number;
  readonly y: number;
  readonly wide: number;
}

export interface Opening {
  /** The date of the map: the woods and the festivals depend on it. */
  readonly day: string;
  readonly theme: 'light' | 'dark';
  /** What the browser remembers of the visitor. */
  readonly storage?: Readonly<Record<string, string>>;
  /** How many times bigger than on a screen of its size: words have to be read on a phone too. */
  readonly zoom?: number;
  /** Pixels of the picture for each one of the film, for who is going to come close. */
  readonly sharper?: number;
  /** In the hand of somebody. */
  readonly phone?: boolean;
  /** Not a second goes by before the first frame. */
  readonly isHeld?: boolean;
}

export interface FilmSetOptions {
  readonly site: string;
  readonly size: { readonly width: number; readonly height: number };
  readonly framesPerSecond: number;
  /** Pixels of the picture for each one of the size. A proof has fewer, but its page is the same. */
  readonly density: number;
}

/**
 * Takes over every clock of the page: frames, dates, chance and animations. While it is held, the same
 * script always gives the same pixels, however long each one takes to draw.
 */
function takeTheClock({ day, isHeld: held }: { day: number; isHeld: boolean }): void {
  const real = {
    frame: globalThis.requestAnimationFrame.bind(globalThis),
    now: performance.now.bind(performance),
  };
  const waiting = new Map<number, FrameRequestCallback>();
  let paper: CanvasRenderingContext2D | null = null;
  let last = 0;
  let isHeld = held;
  let now = 0;
  const time = () => (isHeld ? now : real.now());
  performance.now = time;
  const today = () => day + time();
  globalThis.Date = new Proxy(Date, {
    construct: (RealDate, parts: unknown[]): Date =>
      parts.length === 0 ? new RealDate(today()) : Reflect.construct(RealDate, parts),
    get: (RealDate, key): unknown => (key === 'now' ? today : Reflect.get(RealDate, key)),
  });
  globalThis.requestAnimationFrame = (callback) => {
    last++;
    const id = last;
    waiting.set(id, callback);
    if (!isHeld) {
      real.frame((at) => {
        if (isHeld || !waiting.delete(id)) return;
        callback(at);
      });
    }
    return id;
  };
  globalThis.cancelAnimationFrame = (id) => {
    waiting.delete(id);
  };
  // Chance, but always the same one
  let seed = 7;
  Math.random = () => {
    seed = (seed * 16_807) % 2_147_483_647;
    return seed / 2_147_483_647;
  };
  Object.assign(globalThis, {
    filmClock: {
      hold() {
        if (isHeld) return;
        now = real.now();
        isHeld = true;
      },
      /** What has been moving since the page came begins again. */
      rewind() {
        for (const animation of document.getAnimations()) {
          animation.pause();
          animation.currentTime = 0;
        }
      },
      async expose({ moments, each, rest, start, step }: Exposure) {
        const map = document.querySelector<HTMLCanvasElement>('[data-state] canvas');
        if (!map) throw new Error('There is no map to film');
        if (!paper || paper.canvas.width !== map.width || paper.canvas.height !== map.height) {
          const sheet = document.createElement('canvas');
          [sheet.width, sheet.height] = [map.width, map.height];
          // With eight bits, sixteen thin layers of paint would leave bands in the sky
          const settings: CanvasRenderingContext2DSettings & { readonly colorType: 'float16' } = {
            alpha: false,
            colorType: 'float16',
          };
          paper = sheet.getContext('2d', settings);
          if (!paper) throw new Error('There is no paper');
        }
        paper.globalCompositeOperation = 'source-over';
        paper.globalAlpha = 1;
        paper.fillStyle = '#000';
        paper.fillRect(0, 0, map.width, map.height);
        paper.globalCompositeOperation = 'lighter';
        paper.globalAlpha = 1 / moments;
        for (let moment = 0; moment < moments; moment++) {
          window.filmRig.now = start + step * moment;
          window.filmClock.step(each);
          paper.drawImage(map, 0, 0);
        }
        if (rest > 0) window.filmClock.step(rest);
        const { canvas } = paper;
        const picture = await new Promise<Blob | null>((done) => {
          canvas.toBlob(done, 'image/jpeg', 0.95);
        });
        const bytes = new Uint8Array((await picture?.arrayBuffer()) ?? new ArrayBuffer(0));
        let text = '';
        for (let from = 0; from < bytes.length; from += 32_768) {
          text += String.fromCharCode(...bytes.subarray(from, from + 32_768));
        }
        return btoa(text);
      },
      step(milliseconds: number) {
        now += milliseconds;
        const all = [...waiting.values()];
        waiting.clear();
        for (const callback of all) callback(now);
        for (const animation of document.getAnimations()) {
          animation.pause();
          animation.currentTime = Number(animation.currentTime ?? 0) + milliseconds;
        }
      },
    },
  });
}

/** A phone, in the pixels of a page. */
export const hand = { width: 390, height: 844 } as const;

const within = (value: number, most: number) => Math.max(0, Math.min(most, Math.round(value)));

/** A part of a page, as big as a frame of the film. */
async function cutPage(
  whole: Buffer,
  part: Part,
  frame: { readonly width: number; readonly height: number },
): Promise<Buffer> {
  const page = await sharp(whole).metadata();
  // What is asked for never goes out of the page
  const wide = Math.min(1, part.wide);
  const high = Math.min(1, (wide * page.width * (frame.height / frame.width)) / page.height);
  const left = Math.min(1 - wide, Math.max(0, part.x - wide / 2));
  const top = Math.min(1 - high, Math.max(0, part.y - high / 2));
  const fine = 2;
  const [across, down] = [frame.width * fine, frame.height * fine];
  const [allAcross, allDown] = [Math.round(across / wide), Math.round(down / high)];
  // Only what is going to be seen is made bigger, with a bit more on each side
  const [realAcross, realDown] = [page.width / allAcross, page.height / allDown];
  const from = {
    left: Math.max(0, Math.floor(left * page.width) - 4),
    top: Math.max(0, Math.floor(top * page.height) - 4),
  };
  const taken = {
    width: Math.min(page.width - from.left, Math.ceil(wide * page.width) + 8),
    height: Math.min(page.height - from.top, Math.ceil(high * page.height) + 8),
  };
  const { data, info } = await sharp(whole)
    .extract({ ...from, ...taken })
    .resize(
      Math.max(across, Math.round(taken.width / realAcross)),
      Math.max(down, Math.round(taken.height / realDown)),
      { fit: 'fill' },
    )
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;
  const cut = await sharp(data, { raw: { width, height, channels } })
    .extract({
      left: within(left * allAcross - from.left / realAcross, width - across),
      top: within(top * allDown - from.top / realDown, height - down),
      width: across,
      height: down,
    })
    .raw()
    .toBuffer();
  return sharp(cut, { raw: { width: across, height: down, channels } })
    .resize(frame.width, frame.height)
    .removeAlpha()
    .raw()
    .toBuffer();
}

/** Opens the site on a set: with its clock in our hands and the camera wherever we want. */
export async function openSet({ site, size, framesPerSecond, density }: FilmSetOptions) {
  const browser = await chromium.launch({
    channel: 'chrome',
    args: [
      '--use-angle=metal',
      '--enable-gpu',
      '--ignore-gpu-blocklist',
      '--run-all-compositor-stages-before-draw',
      '--disable-checker-imaging',
    ],
  });

  async function open(
    path: string,
    {
      day,
      theme,
      zoom,
      isHeld = false,
      sharper = 1,
      phone = false,
      storage = { entrance: 'seen', visit: '["offered"]' },
    }: Opening,
  ) {
    // One that is seen in a hand has its own shape. One that is the whole picture has the one of the film: with
    // the other it would be stretched, and its letters with it
    const isInHand = phone && zoom === undefined;
    const nearer = zoom ?? 1;
    const context: BrowserContext = await browser.newContext({
      ...(isInHand
        ? { viewport: hand, deviceScaleFactor: 2 }
        : {
            viewport: {
              width: Math.round(size.width / nearer),
              height: Math.round(size.height / nearer),
            },
            deviceScaleFactor: nearer * density * sharper,
          }),
      ...(phone ? { isMobile: true, hasTouch: true } : {}),
      colorScheme: theme,
      locale: 'es-ES',
    });
    // A layer that is only on this computer is not for a film that everybody will see
    await context.route('**/world/own.glb', (route) => route.fulfill({ status: 204 }));
    // And neither is the weather of whoever films, on the day when they film
    await context.route('**/forecast.json', (route) =>
      route.fulfill({ json: { from: 0, hours: [] } }),
    );
    // Nobody hears a film while it is made. The entrance is a shot of its own. In the others the map is already built
    await context.addInitScript((remembered) => {
      for (const [name, value] of Object.entries({ sound: 'off', ...remembered }))
        localStorage.setItem(name, value);
    }, storage);
    await context.addInitScript(installRig);
    await context.addInitScript(takeTheClock, { day: Date.parse(day), isHeld });
    const page = await context.newPage();
    page.on('pageerror', (error) => {
      console.error(error.message);
    });
    await page.goto(site + path);
    const steps = Math.round(stepsPerSecond / framesPerSecond);
    const step = (times: number) =>
      page.evaluate(
        ({ count, each }) => {
          const { filmClock } = window;
          for (let index = 0; index < count; index++) filmClock.step(each);
        },
        { count: times, each: 1000 / stepsPerSecond },
      );
    const opened: FilmPage = {
      page,
      hold: () =>
        page.evaluate(() => {
          const { filmClock } = window;
          filmClock.hold();
          filmClock.rewind();
        }),
      wait: (seconds) => step(Math.round(seconds * stepsPerSecond)),
      frame: (pace = 1) =>
        page.evaluate(
          ({ count, each }) => {
            const { filmClock } = window;
            for (let index = 0; index < count; index++) filmClock.step(each);
          },
          { count: steps, each: (1000 / stepsPerSecond) * pace },
        ),
      async expose(file, { index, pace, shutter, moments, calm }) {
        const whole = 1000 / framesPerSecond;
        const picture = await page.evaluate((exposure) => window.filmClock.expose(exposure), {
          moments,
          each: (whole * pace * shutter) / moments,
          rest: whole * pace * (1 - shutter),
          start: (index / framesPerSecond) * calm,
          step: (shutter / moments / framesPerSecond) * calm,
        });
        if (file) await writeFile(file, Buffer.from(picture, 'base64'));
      },
      rig: (rig, seconds) =>
        page.evaluate(
          ({ next, lasts }) => {
            window.filmRig.begin(next, lasts);
          },
          { next: rig, lasts: seconds },
        ),
      whereAll: (who) =>
        page.evaluate((names) => names.map((name) => window.filmSet.where(name)), who),
      brothers: (plan) =>
        page.evaluate((next) => {
          window.filmSet.brothers(next);
        }, plan),
      standAt: (eye) =>
        opened.rig({ keys: [{ at: 0, eye, look: [eye[0], eye[1], eye[2] - 1] }] }, 1),
      look: (view) =>
        page.evaluate((to) => {
          window.filmSet.look(to);
        }, view),
      sky: (choice) =>
        page.evaluate((to) => {
          window.filmSet.sky(to);
        }, choice),
      async press(x, y, z) {
        const isThere = await page.evaluate((at) => window.filmSet.press(at), { x, y, z });
        if (!isThere) throw new Error(`There is nothing to press at ${x}, ${y}, ${z}`);
      },
      async shoot(file, parts = []) {
        if (parts.length === 0 || isInHand) {
          await page.screenshot({ path: file, type: 'jpeg', quality: 95 });
          return;
        }
        // Asked for a part of it, the browser goes by whole pixels of the page, and the picture trembles.
        // So the whole page is taken, and it is cut by halves of a pixel of the film
        const whole = await page.screenshot({ type: 'jpeg', quality: 100 });
        const frame = { width: size.width * density, height: size.height * density };
        const cuts = await Promise.all(parts.map((part) => cutPage(whole, part, frame)));
        const [first] = cuts;
        if (!first) return;
        // What the camera goes through while the shutter is open
        const light = new Uint8Array(first.length);
        for (let at = 0; at < light.length; at++) {
          let sum = 0;
          for (const cut of cuts) sum += cut[at] ?? 0;
          light[at] = Math.round(sum / cuts.length);
        }
        await sharp(light, { raw: { ...frame, channels: 3 } })
          .jpeg({ quality: 95 })
          .toFile(file);
      },
      close: () => context.close(),
    };
    return opened;
  }
  return { open, close: () => browser.close() };
}
