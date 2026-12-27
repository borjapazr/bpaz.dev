import { type BrowserContext, chromium, type Page } from '@playwright/test';

import type { CameraView } from '../../packages/map-data/src/index.ts';

/** The clock of the page runs at this pace: the site believes that it goes as smoothly as it can. */
const stepsPerSecond = 60;

export interface Sky {
  readonly hour?: number;
  readonly weather?: 'clear' | 'rain' | 'fog' | 'storm';
}

/** What the page has while it is on the set. The camera is of `scene/film-set.ts`, and the clock is ours. */
declare global {
  interface Window {
    filmSet: {
      look(view: CameraView): void;
      sky(choice: Sky): void;
      press(at: { x: number; y: number; z: number }): boolean;
    };
    filmClock: { hold(): void; rewind(): void; step(milliseconds: number): void };
  }
}

export interface FilmPage {
  readonly page: Page;
  /** From here on, time only goes by when somebody says so. */
  hold(): Promise<void>;
  /** So many seconds go by, all at once: nobody sees them. */
  wait(seconds: number): Promise<void>;
  /** The next frame. */
  frame(): Promise<void>;
  look(view: CameraView): Promise<void>;
  sky(choice: Sky): Promise<void>;
  press(x: number, y: number, z: number): Promise<void>;
  shoot(path: string): Promise<void>;
  close(): Promise<void>;
}

export interface Opening {
  /** The date of the map: the woods and the festivals depend on it. */
  readonly day: string;
  readonly theme: 'light' | 'dark';
  /** What the browser remembers of the visitor. */
  readonly storage?: Readonly<Record<string, string>>;
  /** How many times bigger than on a screen of its size: words have to be read on a phone too. */
  readonly zoom?: number;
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
      zoom = 1,
      isHeld = false,
      storage = { entrance: 'seen', visit: '["offered"]' },
    }: Opening,
  ) {
    const context: BrowserContext = await browser.newContext({
      viewport: { width: Math.round(size.width / zoom), height: Math.round(size.height / zoom) },
      deviceScaleFactor: zoom * density,
      colorScheme: theme,
      locale: 'es-ES',
    });
    // A layer that is only on this computer is not for a film that everybody will see
    await context.route('**/world/own.glb', (route) => route.fulfill({ status: 204 }));
    // The entrance is a shot of its own. In the others the map is already built
    await context.addInitScript((remembered) => {
      for (const [name, value] of Object.entries(remembered)) localStorage.setItem(name, value);
    }, storage);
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
      frame: () => step(steps),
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
      async shoot(file) {
        await page.screenshot({ path: file, type: 'jpeg', quality: 95 });
      },
      close: () => context.close(),
    };
    return opened;
  }
  return { open, close: () => browser.close() };
}
