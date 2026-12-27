import type { CameraView } from '../../packages/map-data/src/index.ts';
import type { FilmPage, Opening } from './set.ts';

/**
 * The script of the trailer. Everything falls on a grid of 120 beats a minute, so half a second is a
 * beat and every cut is on one of them. The music, in `score.py`, has the same grid.
 */
export interface Shot {
  readonly name: string;
  readonly seconds: number;
  readonly path: string;
  readonly opening: Opening;
  /** Before the first frame. The map is complete and the clock is held. */
  readonly prepare?: (film: FilmPage) => Promise<void>;
  /** Before each frame, with how much of the shot has gone by, from 0 to 1. */
  readonly each?: (film: FilmPage, amount: number, seconds: number) => Promise<void>;
  /** The website is what is filmed, and not only the map. */
  readonly isWebsite?: boolean;
}

const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;
/** Slow at both ends, but never still: a camera that stops dead looks like a mistake. */
const glide = (amount: number) => 0.8 * (amount * amount * (3 - 2 * amount)) + 0.2 * amount;

/** From one view to another. The distance goes by proportions, or the end would be a rush. */
export function travel(from: CameraView, to: CameraView, ease = glide) {
  return (film: FilmPage, amount: number) => {
    const t = ease(amount);
    return film.look({
      x: mix(from.x, to.x, t),
      y: mix(from.y, to.y, t),
      z: mix(from.z, to.z, t),
      distance: Math.exp(mix(Math.log(from.distance), Math.log(to.distance), t)),
      azimuth: mix(from.azimuth, to.azimuth, t),
      elevation: mix(from.elevation, to.elevation, t),
    });
  };
}

const view = (
  x: number,
  y: number,
  z: number,
  distance: number,
  azimuth: number,
  elevation: number,
): CameraView => ({ x, y, z, distance, azimuth, elevation });

const autumn = '2026-11-14T12:00:00+01:00';
const summer = '2026-07-18T12:00:00+02:00';
const winter = '2026-12-20T12:00:00+01:00';
const world = (query: string) => `/es/world?${query}`;
/** Sets the hour, and lets the sky get there. */
const at =
  (hour: number, seconds = 3) =>
  async (film: FilmPage): Promise<void> => {
    await film.sky({ hour, weather: 'clear' });
    await film.wait(seconds);
  };

/** Along the hill: how far from its middle each letter of the name is. */
const letter = (metres: number) => [-1.1 + metres * 0.955, 10.4, -55.7 + metres * 0.296] as const;
/** When each stone falls. */
const pushes = [
  [0.1, letter(-14.4)],
  [0.5, letter(-9.4)],
  [0.9, letter(0.4)],
] as const;

/** A question to Jen, and what the site says about it: the same words as on the page about him. */
const question = '¿Qué hizo en Plexus?';
const answer =
  'Casi diez años: entró de desarrollador, salió de arquitecto y, por el camino, formó parte del equipo de I+D.';
const asked = 1.5;
const answers = 2.8;

declare global {
  interface Window {
    /** What Jen has said so far, and whether that is all. Put there by `answerByHand`. */
    sayNext(text: string, isWhole: boolean): void;
  }
}

/**
 * Runs in the page. The answer of a model never takes the same time twice, so here the words come when
 * the script says, through the same events of AG-UI.
 */
function answerByHand(): void {
  const askTheServer = window.fetch.bind(window);
  let send: ((event: object) => void) | null = null;
  let said = '';
  let isOver = false;
  window.fetch = (input, init) => {
    const address = input instanceof Request ? input.url : input.toString();
    if (!address.endsWith('/api/agent')) return askTheServer(input, init);
    const words = new TextEncoder();
    const body = new ReadableStream<Uint8Array>({
      start(stream) {
        send = (event) => {
          stream.enqueue(words.encode(`data: ${JSON.stringify(event)}\n\n`));
        };
      },
    });
    return Promise.resolve(new Response(body, { status: 200 }));
  };
  window.sayNext = (text, isWhole) => {
    if (isOver) return;
    if (said === '') send?.({ type: 'TEXT_MESSAGE_START' });
    send?.({ type: 'TEXT_MESSAGE_CONTENT', delta: text.slice(said.length) });
    said = text;
    if (!isWhole) return;
    isOver = true;
    const citations = [{ id: 'stage:Plexus Tech', title: 'Plexus Tech', href: '/es/about' }];
    const result = { text, citations, source: 'model' };
    send?.({ type: 'RUN_FINISHED', result });
  };
}

/** Where the pointer goes on the home page: over the drawing, and then to the button. */
const pointer: readonly (readonly [seconds: number, x: number, y: number])[] = [
  [0, 0.97, 0.7],
  [1.4, 0.9, 0.62],
  [2.5, 0.76, 0.3],
  [3.5, 0.86, 0.66],
  [4.1, 0.8, 0.8],
  [5.1, 0.125, 0.835],
  [7, 0.125, 0.835],
];

export const shots: readonly Shot[] = [
  {
    // One take: the page draws itself, the light looks for something, and somebody presses the button
    name: 'home',
    seconds: 13.5,
    path: '/es',
    opening: {
      day: autumn,
      theme: 'light',
      isHeld: true,
      zoom: 4 / 3,
      storage: { visit: '["offered"]' },
    },
    isWebsite: true,
    async prepare({ page }) {
      // Nobody is going to skip it
      await page.addStyleTag({ content: '[class*="skip"] { visibility: hidden !important; }' });
    },
    async each({ page }, _amount, seconds) {
      const next = pointer.findIndex(([time]) => time > seconds);
      const [from, to] = [pointer[next - 1], pointer[next]];
      if (!from || !to) return;
      const t = (seconds - from[0]) / (to[0] - from[0]);
      const soft = t * t * (3 - 2 * t);
      const { width, height } = page.viewportSize() ?? { width: 1920, height: 1080 };
      await page.mouse.move(mix(from[1], to[1], soft) * width, mix(from[2], to[2], soft) * height);
      // The lighthouse lights up six seconds and a half later, on the first beat of a bar
      if (Math.abs(seconds - 5.5) < 1 / 60) {
        await page.getByRole('link', { name: 'Entrar en mi mundo' }).first().click();
      }
    },
  },
  {
    name: 'lighthouse',
    seconds: 4,
    path: world('moment=sunset&weather=clear'),
    opening: { day: summer, theme: 'light' },
    prepare: at(20.9),
    each: travel(view(-56, 6, 10, 46, -1.25, 0.1), view(-57, 7, 9, 30, -0.55, 0.13)),
  },
  {
    name: 'cathedral',
    seconds: 2.5,
    path: world('moment=sunset&weather=clear'),
    opening: { day: summer, theme: 'light' },
    prepare: at(20.4),
    each: travel(view(3, 9.6, 8, 40, -1.05, 0.16), view(1.5, 10.4, 6, 23, -0.72, 0.08)),
  },
  {
    name: 'borja',
    seconds: 3,
    path: world('moment=midday&weather=clear'),
    opening: { day: summer, theme: 'light' },
    async prepare(film) {
      await film.look(view(36, 5, 10, 60, -0.42, 0.2));
      await at(19.4)(film);
      await film.look(view(36.9, 5.4, 0.1, 6.4, 0.05, 0.1));
      await film.wait(0.3);
    },
    each: travel(view(36.95, 5.4, 0.1, 6.4, 0.05, 0.1), view(36.95, 5.5, 0.1, 4.6, -0.14, 0.08)),
  },
  {
    name: 'cows',
    seconds: 2.5,
    path: world('moment=midday&weather=clear'),
    opening: { day: autumn, theme: 'light' },
    async prepare(film) {
      await at(10.4, 11)(film);
    },
    each: travel(view(63.8, 5.1, -1.4, 9.5, 2.75, 0.2), view(63.8, 5.2, -1.4, 7.6, 2.45, 0.16)),
  },
  {
    name: 'letters',
    seconds: 3,
    path: world('moment=sunset&weather=clear'),
    opening: { day: summer, theme: 'light' },
    prepare: at(20.6),
    async each(film, amount, seconds) {
      await travel(view(-6, 11, -55, 40, -0.55, 0.12), view(-1, 11, -55, 31, -0.15, 0.1))(
        film,
        amount,
      );
      const pushed = pushes.find(([time]) => Math.abs(seconds - time) < 1 / 60);
      if (pushed) await film.press(...pushed[1]);
    },
  },
  {
    name: 'whale',
    seconds: 3.5,
    path: '/es/world?secret=whale',
    opening: { day: summer, theme: 'light' },
    async prepare(film) {
      await at(19.9, 15.6)(film);
    },
    each: travel(view(-77, 2.4, 20.2, 27, -1, 0.08), view(-75.4, 2.5, 22.4, 25, -0.98, 0.07)),
  },
  {
    name: 'jen',
    seconds: 5,
    path: '/es/about',
    opening: { day: summer, theme: 'dark', zoom: 1.875 },
    isWebsite: true,
    async prepare(film) {
      const { page } = film;
      await page.evaluate(answerByHand);
      await film.wait(2);
      await page.getByRole('button', { name: 'Jen, la urraca' }).first().click();
      await page.getByRole('textbox', { name: 'Pregúntale a Jen' }).first().waitFor();
      await film.wait(1.5);
    },
    async each({ page }, _amount, seconds) {
      const field = page.getByRole('textbox', { name: 'Pregúntale a Jen' }).first();
      const typed = Math.min(question.length, Math.max(0, Math.round((seconds - 0.2) * 19)));
      if (seconds < asked) await field.fill(question.slice(0, typed));
      else if (seconds - asked < 1 / 30) await field.press('Enter');
      const said = Math.min(1, (seconds - answers) / 1.3);
      if (said > 0) {
        await page.evaluate(
          ({ text, isWhole }) => {
            window.sayNext(text, isWhole);
          },
          { text: answer.slice(0, Math.round(said * answer.length)), isWhole: said === 1 },
        );
      }
    },
  },
  {
    name: 'nightfall',
    seconds: 3,
    path: world('moment=midday&weather=clear'),
    opening: { day: autumn, theme: 'light' },
    async each(film, amount) {
      await travel(view(4, 8, 8, 150, -0.72, 0.24), view(8, 8, 6, 128, -0.42, 0.22))(film, amount);
      await film.sky({ hour: mix(16.6, 21.6, amount), weather: 'clear' });
    },
  },
  {
    name: 'lp45',
    seconds: 3,
    path: '/es/world/lp45?moment=sunset&weather=clear',
    opening: { day: summer, theme: 'dark' },
    async prepare(film) {
      await film.sky({ hour: 19.5, weather: 'clear' });
      await film.wait(1);
      await film.sky({ hour: 22.8, weather: 'clear' });
      await film.wait(1.2);
    },
    each: travel(view(26.4, 6.3, -20, 17, 0.75, 0.3), view(26.4, 6.2, -20, 12.5, 0.35, 0.24)),
  },
  {
    name: 'fiesta',
    seconds: 2.5,
    path: '/es/world/fiesta?moment=night&weather=clear',
    opening: { day: summer, theme: 'dark' },
    prepare: at(23.2),
    each: travel(view(79, 6.8, -27, 30, -0.3, 0.2), view(78, 7.4, -30, 18, -0.55, 0.1)),
  },
  {
    name: 'tractor',
    seconds: 3.5,
    path: world('secret=tractor'),
    opening: { day: autumn, theme: 'dark' },
    async prepare(film) {
      await at(22.4)(film);
      await film.look(view(46, 5.4, -7.2, 14, 0.4, 0.2));
      await film.wait(2);
      await film.press(39.7, 5.2, -6.55);
      await film.wait(1.7);
    },
    each: travel(view(48, 5.3, -7.2, 13, 0.75, 0.13), view(53, 5.3, -7.4, 11, 0.95, 0.12)),
  },
  {
    name: 'bikes',
    seconds: 5,
    path: world('secret=bikes'),
    opening: { day: summer, theme: 'dark' },
    async prepare(film) {
      await at(22.3)(film);
      await film.look(view(-22.4, 4.6, 20.8, 10.5, 0.35, 0.3));
      await film.wait(2);
      await film.press(-22.5, 4.6, 20.8);
      await film.wait(6.5);
    },
    each: travel(view(-56, 16.4, 16, 40, 0.56, -0.05), view(-58, 16.2, 13, 38, 0.44, -0.04)),
  },
  {
    name: 'end',
    seconds: 6,
    path: world('moment=night&weather=clear'),
    opening: { day: winter, theme: 'dark' },
    prepare: at(22.3),
    each: travel(view(-34, 8, 6, 74, -0.95, 0.12), view(2, 14, 10, 205, -0.54, 0.24)),
  },
];
