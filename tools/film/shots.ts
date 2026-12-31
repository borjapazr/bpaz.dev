import { cameraPosition, type Point3 } from '../../apps/web/src/world/domain/camera.ts';
import {
  daylightOf,
  galicianTime,
  lightAt,
  moonAt,
} from '../../apps/web/src/world/domain/hours.ts';
import { ballAt, meadow } from '../../apps/web/src/world/domain/life/game.ts';
import { rideShot } from '../../apps/web/src/world/domain/life/ride-shots.ts';
import {
  bikeAt,
  farewell,
  goodbye,
  guestPlace,
  looksBack,
  marks,
  secondOf,
} from '../../apps/web/src/world/domain/life/ride.ts';
import { createRace, mooring } from '../../apps/web/src/world/domain/life/speedboat.ts';
import { onTheRoad } from '../../apps/web/src/world/domain/life/two-magpies.ts';
import { arcIn } from '../../apps/web/src/world/domain/life/welder.ts';
import { type CameraView, festivalsOnMap } from '../../packages/map-data/src/index.ts';
import { type Asking, askJen } from './jen.ts';
import type { Key, Place } from './rig.ts';
import type { FilmPage, Opening } from './set.ts';
import type { Shot } from './shot.ts';

/**
 * The script of the trailer. Everything falls on a grid of 120 beats a minute, so half a second is a
 * beat and every cut is on one of them. The music is asked for with the same grid: see `music.ts`.
 */

const autumn = '2026-11-14T12:00:00+01:00';
const summer = '2026-07-18T12:00:00+02:00';
const winter = '2026-12-20T12:00:00+01:00';
const world = (query = '') => `/es/world${query && `?${query}`}`;
const day = { day: summer, theme: 'light' } as const satisfies Opening;
const woods = { day: autumn, theme: 'light' } as const satisfies Opening;
const night = { day: summer, theme: 'dark' } as const satisfies Opening;
/** In July there is still light at that hour: good to see who rides, and not for the moon. */
const longNight = { day: autumn, theme: 'dark' } as const satisfies Opening;

const key = (at: number, eye: Place, look: Place, fov?: number, roll?: number): Key => ({
  at,
  eye,
  look,
  ...(fov === undefined ? {} : { fov }),
  ...(roll === undefined ? {} : { roll }),
});

/** The ones of `traffic.ts`, by their number. */
const cars = Array.from({ length: 43 }, (_, index) => `cars:${String(index)}`);

/** Next to the two of them, who on the road are as small as the cars. */
const sized = ([x, y, z]: Place): Place => [x * onTheRoad, y * onTheRoad, z * onTheRoad];

/** From a view of the site to the same one with our camera. */
function from(view: CameraView, at: number, fov = 30): Key {
  const { x, y, z } = cameraPosition(view);
  return key(at, [x, y, z], [view.x, view.y, view.z], fov);
}

type Weather = 'clear' | 'rain' | 'fog' | 'storm';
/** Sets the hour, lets the sky get there and looks at the place, so that whoever lives there comes. */
const at =
  (hour: number, look: Place, seconds = 3, weather: Weather = 'clear', moon?: number) =>
  async (film: FilmPage): Promise<void> => {
    await film.sky({ hour, weather, ...(moon === undefined ? {} : { moon }) });
    await film.look({
      x: look[0],
      y: look[1],
      z: look[2],
      distance: 22,
      azimuth: 0,
      elevation: 0.3,
    });
    await film.wait(seconds);
    await film.page.waitForTimeout(900);
    await film.wait(0.5);
  };

/** Waits, with the world going on, until something is where the camera needs it. */
async function until(
  film: FilmPage,
  who: readonly string[],
  isThere: (place: Place, ahead: Place) => boolean,
  every = 0.25,
): Promise<string> {
  for (let tries = 0; tries < 400; tries++) {
    // eslint-disable-next-line no-await-in-loop
    const places = await film.whereAll(who);
    const found = places.findIndex(
      (place) =>
        place && isThere([place.x, place.y, place.z], [place.east.x, place.east.y, place.east.z]),
    );
    if (found >= 0) return who[found] ?? '';
    // eslint-disable-next-line no-await-in-loop
    await film.wait(every);
  }
  throw new Error(`${who[0] ?? 'Nobody'} never got there`);
}

/** Somebody takes the torc, and so many seconds go by. */
const takeTheTorc = (seconds: number) => async (film: FilmPage) => {
  await at(18.6, [-28, 5, 19])(film);
  await film.press(-26.45, 5.3, 19.75);
  await film.wait(seconds);
};

const isGone = ([x, , z]: Place) => Math.hypot(x - mooring.x, z - mooring.z) > 0.3;
/** The boat with the empanada leaves, and so many seconds of its race go by. A bit later, there are others on the water. */
const takeTheBoat =
  (seconds: number, later = 0) =>
  async (film: FilmPage) => {
    await at(11.5, [mooring.x, 1, mooring.z], 3 + later)(film);
    await film.standAt([-43, 3, 33]);
    await film.press(mooring.x, 0.4, mooring.z);
    await until(film, ['speedboat'], isGone, 0.05);
    const race = createRace(16);
    let gone = 0;
    while (race.metresAt(gone) < 0.35) gone += 0.02;
    await film.wait(seconds - gone);
  };

/** Waits until who welds begins a stretch that lasts for the whole shot. */
async function untilHeWelds(film: FilmPage, seconds: number): Promise<void> {
  const isWelding = (now: number) =>
    Array.from({ length: 12 }, (_, index) => arcIn(now + (index / 11) * seconds)).every(
      (power) => power > 0.2,
    );
  for (let tries = 0; tries < 400; tries++) {
    // eslint-disable-next-line no-await-in-loop
    const now = await film.page.evaluate(() => performance.now() / 1000);
    if (isWelding(now)) return;
    // eslint-disable-next-line no-await-in-loop
    await film.wait(0.1);
  }
}

/** Along the hill: how far from its middle each letter of the name is. */
const letter = (metres: number): Place => [-1.1 + metres * 0.955, 10.4, -55.7 + metres * 0.296];
/** When each stone falls. */
const pushes = [
  [0.1, letter(-14.4)],
  [0.35, letter(-9.4)],
  [0.6, letter(-4.6)],
  [0.85, letter(0.4)],
] as const;

/** The ball of a round, from one second to another, as the camera follows it. */
const ballKeys = (starts: number, seconds: number, eye: (part: number) => Place, fov: number) =>
  Array.from({ length: 12 }, (_, index) => {
    const part = index / 11;
    const ball = ballAt(starts + part * seconds);
    return key(
      part * seconds,
      eye(part),
      // Nobody follows a ball down to the ground with their whole head
      [meadow.x + ball.x, meadow.y + Math.max(0.55, ball.y), meadow.z + ball.z],
      fov,
    );
  });

/** The two brothers on the meadow, so many seconds after they began. */
const playing = (seconds: number) => async (film: FilmPage) => {
  await at(18.7, [32.8, 5, -6.9])(film);
  await film.brothers('game');
  await film.wait(seconds);
};

/**
 * The four bikes at a second of their story. Their riders take a moment to come out of the hut, so the clock
 * starts when they take off, and the last bit is by eye.
 */
const riding =
  (seconds: number, who: 'bikes:0' | 'guest' = 'bikes:0', hour = 22.6) =>
  async (film: FilmPage) => {
    await at(22.6, [-22.4, 5, 20.8], 3, 'clear', 0.5)(film);
    await film.press(-23.35, 4.5, 20.25);
    // Their riders come by the real clock, and with them the hour of the site for this. The film has its own
    await film.page.waitForTimeout(1500);
    await film.wait(0.1);
    await film.sky({ hour, weather: 'clear', moon: 0.5 });
    const waitFor = (name: string, wanted: Point3, near: number) =>
      until(
        film,
        [name],
        ([x, y, z]) => Math.hypot(x - wanted.x, y - wanted.y, z - wanted.z) < near,
        0.03,
      );
    const first = Math.min(seconds, secondOf(marks.takesOff) - 0.1);
    await waitFor('bikes:0', bikeAt(first, 0), 0.35);
    if (seconds - first < 1) return;
    await film.wait(seconds - first - 0.8);
    await (who === 'guest'
      ? waitFor(who, guestPlace(seconds), 0.2)
      : waitFor(who, bikeAt(seconds, 0), 0.35));
  };

/** From so far that they are as big as the moon behind them. */
function acrossTheMoon(seconds: number, lens = 1): Key[] {
  const { day: date, offset } = galicianTime(new Date(autumn));
  const { nightCourse } = lightAt(22.6, daylightOf(date, offset));
  const moon = moonAt(nightCourse);
  const { view, zoom } = rideShot(secondOf(marks.moon), { isTall: false, moon }) ?? {};
  if (!view || !zoom) throw new Error('There is no moon');
  const eye = cameraPosition(view);
  const fov = (2 * Math.atan(Math.tan(Math.PI / 12) / zoom) * 180) / Math.PI;
  const still = (now: number, closer: number) =>
    key(now, [eye.x, eye.y, eye.z], [view.x, view.y + 0.2, view.z], fov * closer);
  return [still(0, 1.6 * lens), still(seconds, 1.45 * lens)];
}

/** With who goes up in the light, and looks back. */
const goingHome = (seconds: number, pace = 1): Key[] =>
  [0, 0.5, 1].map((part) => {
    const now = part * seconds;
    const { x, y, z } = guestPlace(farewell + goodbye.rises + 0.65 + now * pace);
    const away = 1.9 + part * 0.5;
    return key(
      now,
      [x + Math.sin(looksBack) * away, y + 0.12, z + Math.cos(looksBack) * away],
      [x, y + 0.24, z],
      46,
      0.02 - part * 0.04,
    );
  });

/** Slower between two seconds, and softly. */
const slowly =
  (starts: number, ends: number, slow: number) =>
  (seconds: number): number => {
    const soft = 0.12;
    const inside =
      Math.min(1, Math.max(0, (seconds - starts) / soft)) *
      Math.min(1, Math.max(0, (ends - seconds) / soft));
    return 1 - (1 - slow) * inside;
  };

const home = {
  day: autumn,
  theme: 'light',
  isHeld: true,
  zoom: 4 / 3,
  sharper: 2,
  // It is asked for: in the film for phones it would not be there
  storage: { entrance: 'filmed', visit: '["offered"]' },
} as const satisfies Opening;
/** Nobody is going to skip the entrance. */
const hideSkip = async ({ page }: FilmPage) => {
  // Nor is anybody going to read the card of the map, that comes in at the end
  await page.addStyleTag({
    content:
      '[class*="skip"], [class*="instrument"], main aside, output { visibility: hidden !important; }',
  });
};
/** The pointer, from one place of the page to another. */
async function point(
  film: FilmPage,
  seconds: number,
  way: readonly (readonly [at: number, x: number, y: number])[],
): Promise<void> {
  const next = Math.max(
    1,
    way.findIndex(([time]) => time > seconds),
  );
  const [one, other] = [way[next - 1], way[next]];
  if (!one || !other) return;
  const part = Math.min(1, (seconds - one[0]) / (other[0] - one[0]));
  const soft = part * part * (3 - 2 * part);
  const { width, height } = film.page.viewportSize() ?? { width: 1440, height: 810 };
  const along = (axis: 1 | 2) => one[axis] + (other[axis] - one[axis]) * soft;
  await film.page.mouse.move(along(1) * width, along(2) * height);
}

const phone = { day: summer, theme: 'light', phone: true } as const satisfies Opening;

/**
 * The page is told a bit faster than it goes. Then the five of them build in a hurry, and the light of the
 * lighthouse takes its time: faster than that, the white walls that it goes over are flashes.
 */
const presses = 3.3;
const hurry = 5.3 / presses;
const lights = 6.4;

/** One, silence: a page of paper, a pencil and a light. */
const cold: readonly Shot[] = [
  {
    // One take, as if somebody were there: a pencil, a light that looks for something, a hand that presses,
    // and the country. The lighthouse lights up on the last beat, and with it everything else
    name: 'opening',
    seconds: 10,
    path: '/es',
    opening: home,
    async prepare(film) {
      await hideSkip(film);
      // First the name. Small letters that cross the screen while the camera goes back are a flicker
      await film.page.addStyleTag({
        content: '[data-view="overview"] > :not(h1) { opacity: var(--said, 0); }',
      });
    },
    async act(film, passed, isMoment) {
      const seconds = passed * hurry;
      const said = Math.min(1, Math.max(0, (seconds - 2.2) / 1));
      await film.page.evaluate(
        (now) => {
          document.documentElement.style.setProperty('--said', String(now));
        },
        said * said * (3 - 2 * said),
      );
      if (seconds > 3 && seconds < 5.4) {
        await point(film, seconds, [
          [3, 0.86, 0.3],
          [4.1, 0.84, 0.72],
          [5, 0.125, 0.835],
          [5.4, 0.125, 0.835],
        ]);
      }
      // When the country is there its controls come in, and here there is nobody to use them
      if (isMoment(9)) {
        await film.page.addStyleTag({
          content: 'header, [class*="bar"] { visibility: hidden !important; }',
        });
      }
      if (!isMoment(presses)) return;
      await film.page.getByRole('link', { name: 'Entrar en mi mundo' }).first().click();
      // Its pieces come by the real clock, and the one of the film waits for them. What the browser moves by
      // itself from one page to the next has to wait too, or it is over before the next frame
      for (let tries = 0; tries < 60; tries++) {
        // eslint-disable-next-line no-await-in-loop
        await film.page.evaluate(() => {
          window.filmClock.step(0);
        });
        // eslint-disable-next-line no-await-in-loop
        await film.page.waitForTimeout(100);
      }
    },
    pace: (seconds) => (seconds < presses ? hurry : seconds < lights ? 2.15 : 0.84),
    page: [
      // The name, whole. Then the page that it is on: nothing is cut in half and left there
      { at: 0, x: 0.215, y: 0.215, wide: 0.42 },
      { at: 0.9 / hurry, x: 0.22, y: 0.215, wide: 0.43 },
      { at: 3.4 / hurry, x: 0.5, y: 0.5, wide: 1 },
      { at: 5.3 / hurry, x: 0.47, y: 0.54, wide: 0.94 },
      { at: 5.95 / hurry, x: 0.5, y: 0.5, wide: 1 },
      { at: 10, x: 0.5, y: 0.5, wide: 0.95 },
    ],
    tall: {
      seconds: 10,
      // As wide as a phone, or it would be the page of a computer in a narrow frame
      opening: { ...home, zoom: 1080 / 412, sharper: 1.5 },
      // So close, what is built and what goes by would flicker
      trail: 3,
      trailFrom: presses + 0.4,
      page: [
        { at: 0, x: 0.5, y: 0.1, wide: 0.94 },
        { at: 2, x: 0.5, y: 0.5, wide: 1 },
        { at: 10, x: 0.5, y: 0.5, wide: 1 },
      ],
    },
  },
];

/** Two, the sea and the country. */
const country: readonly Shot[] = [
  {
    name: 'skim',
    seconds: 2.5,
    path: world('moment=sunrise&weather=clear'),
    opening: day,
    prepare: at(7.4, [-58, 4, 10]),
    rig: {
      shake: 0.5,
      keys: [
        key(0, [-92, 0.75, 21], [-62, 3.6, 10.5], 62, 0.1),
        key(1.5, [-70, 0.9, 14.6], [-55.5, 6.4, 9], 62, 0.03),
        key(2.5, [-62.5, 7.4, 11.6], [-54.6, 10.6, 8.9], 56, -0.06),
      ],
    },
    tall: {},
  },
  {
    name: 'boat',
    seconds: 1.5,
    path: world('moment=midday&weather=clear'),
    opening: day,
    prepare: at(9.3, [-64, 2, 58]),
    async rig(film) {
      // Out at sea, on its way round the Cíes
      const who = await until(film, ['trawler:0'], ([x, , z]) => x < -52 && z < 70, 0.5);
      return {
        on: { who, ahead: 'east', soft: 0.15 },
        shake: 0.9,
        keys: [
          key(0, [4.6, 0.7, 3.6], [-0.6, 1.1, 0], 58, -0.05),
          key(1.5, [-4.4, 1.5, 3.9], [1.4, 1.1, 0], 58, 0.05),
        ],
      };
    },
  },
  {
    // Behind it and beside it, until the first wave takes it out of the water
    name: 'speedboat',
    seconds: 2.5,
    path: world('secret=speedboat'),
    opening: day,
    prepare: takeTheBoat(4.2),
    pace: slowly(1.35, 2.2, 0.5),
    rig: {
      on: { who: 'speedboat', ahead: 'east', soft: 0.12 },
      shake: 1.8,
      keys: [
        key(0, [-6.4, 1.5, 1.9], [1.6, 0.5, 0], 62, 0.06),
        key(1.1, [-3.4, 0.75, 4.2], [0.8, 0.55, 0], 60, -0.05),
        key(2.5, [1.6, 0.35, 5.4], [0.5, 0.75, 0], 56, 0.04),
      ],
    },
    tall: {
      // By then it is over nobody. And the camera is nearer in the end: a moored boat passed in front of it
      prepare: takeTheBoat(4.1, 4),
      rig: {
        on: { who: 'speedboat', ahead: 'east', soft: 0.12 },
        shake: 1.8,
        keys: [
          key(0, [-6.4, 1.5, 1.9], [1.6, 0.5, 0], 62, 0.06),
          key(1.1, [-3.4, 0.8, 3.7], [0.8, 0.55, 0], 62, -0.05),
          key(2.5, [1.6, 0.75, 3.9], [0.5, 0.7, 0], 62, 0.04),
        ],
      },
    },
  },
  {
    name: 'buoys',
    seconds: 2,
    path: world('moment=sunset&weather=clear'),
    opening: day,
    prepare: at(20.5, [-56, 3, -12]),
    shutter: 1,
    rig: {
      shake: 0.3,
      keys: [
        key(0, [-48.4, 1.1, 0.6], [-53.4, 3.2, -6.6], 60, 0.05),
        key(1, [-56.4, 1.5, -6.4], [-61.6, 3.6, -15.6], 60, -0.07),
        key(2, [-58.6, 2.4, -17.8], [-54.4, 3.8, -29], 60, 0.04),
      ],
    },
    tall: { calm: 0.24, shutter: 1 },
  },
  {
    // From its bow, between the buoys: what it carries is in front of everything
    name: 'rush',
    seconds: 1.5,
    path: world('secret=speedboat'),
    opening: day,
    prepare: takeTheBoat(9.9),
    rig: {
      on: { who: 'speedboat', ahead: 'east', soft: 0.08 },
      shake: 1.6,
      keys: [
        key(0, [4.6, 1.25, 1.5], [-0.4, 0.7, 0], 54, -0.08),
        key(1.5, [3.7, 1.5, -1.3], [-0.2, 0.7, 0], 54, 0.07),
      ],
    },
  },
  {
    name: 'whale',
    seconds: 1.5,
    path: world('secret=whale'),
    opening: day,
    prepare: at(19.9, [-77, 2, 20], 16.3),
    rig: {
      shake: 0.7,
      keys: [
        // From behind, where its tail opens like a fan
        key(0, [-88.4, 1, 11.4], [-77.2, 2, 21.4], 29, 0.02),
        key(1.5, [-86.9, 1.2, 12.5], [-76.4, 2.9, 22.4], 25, -0.01),
      ],
    },
    tall: {},
  },
  {
    name: 'surf',
    seconds: 1,
    path: world('moment=sunset&weather=clear'),
    opening: day,
    prepare: at(19.8, [26, 1, -78]),
    rig: {
      on: { who: 'surfers:0', ahead: 'east', soft: 0.3 },
      shake: 0.9,
      keys: [
        key(0, [2.6, 0.35, 2.9], [0, 0.75, 0], 48, 0.05),
        key(1, [1.6, 0.4, 3.2], [0, 0.8, 0], 46, -0.03),
      ],
    },
  },
  {
    name: 'rande',
    seconds: 2,
    path: world('moment=sunset&weather=clear'),
    opening: day,
    prepare: at(19.6, [-3, 6, 36]),
    shutter: 1,
    async rig(film) {
      // Into the bridge, between its cables
      const who = await until(
        film,
        cars,
        ([x, , z], [, , south]) => z > 28 && z < 32 && x > -12 && x < 6 && Math.abs(south) > 0.75,
      );
      const [car] = await film.whereAll([who]);
      if (!car) throw new Error('The car has gone');
      // From where the car was, up between the cables and past the first tower: any of them near the lens would go by too
      // fast to be looked at, and a dark stripe that crosses the sky again and again is a flash
      const beside = (ahead: number, up: number, aside: number): Place => [
        car.x + car.east.x * ahead + car.south.x * aside,
        car.y + up,
        car.z + car.east.z * ahead + car.south.z * aside,
      ];
      return {
        shake: 0.4,
        keys: [
          key(0, beside(-0.4, 1.8, -0.55), beside(12, 1.5, -0.2), 48, 0.05),
          key(2, beside(1.3, 2.2, -0.6), beside(14, 1.2, -0.2), 44, -0.03),
        ],
      };
    },
    tall: { calm: 0.5, shutter: 1 },
  },
  {
    // Both of them, on the road of the village
    name: 'both',
    seconds: 2,
    path: world('moment=sunset&weather=clear'),
    opening: day,
    // Houses that go by at full speed are a flicker
    shutter: 1,
    pace: () => 0.2,
    async prepare(film) {
      await at(20.6, [-51, 4, 8])(film);
      await film.press(-51.3, 3.95, 8.6);
      await film.wait(1);
      await film.press(-51.3, 3.95, 8.6);
      await film.page.waitForTimeout(3000);
      await film.wait(8);
    },
    async rig(film) {
      await until(film, ['moto'], ([x, , z]) => x > 44 && z > 3.5, 0.05);
      // Past the wall and the tree that hangs over the road, where it opens and there is only sky
      await film.wait(2.1);
      return {
        on: { who: 'moto', ahead: 'east', soft: 0.02 },
        shake: 0.6,
        keys: [
          key(0, sized([3.2, 0.7, -0.7]), sized([0, 1.02, 0]), 40, 0.04),
          key(2, sized([2.7, 0.85, -1.7]), sized([0, 1.05, 0]), 38, -0.02),
        ],
      };
    },
    tall: {},
  },
  {
    // Whose world it is
    name: 'hello',
    seconds: 1,
    path: world('moment=midday&weather=clear'),
    opening: day,
    async prepare(film) {
      await at(18.9, [36.6, 5, 0.1])(film);
      // His brother has other things to do today, and he does not go for a walk
      await film.brothers('away');
      await film.standAt([36, 5.4, 4]);
      await film.wait(1.3);
    },
    shutter: 1,
    rig: {
      shake: 0.4,
      keys: [
        key(0, [35.5, 4.78, 1.9], [36.62, 5.5, 0.1], 48, -0.05),
        key(1, [35.75, 4.85, 1.5], [36.62, 5.58, 0.1], 42, 0.02),
      ],
    },
    // In a narrow frame the turn is all that is seen, and it was a flicker
    tall: {
      rig: {
        shake: 0.3,
        keys: [
          key(0, [35.55, 4.8, 1.8], [36.62, 5.5, 0.1], 46, -0.03),
          key(1, [35.75, 4.85, 1.5], [36.62, 5.58, 0.1], 42, 0.02),
        ],
      },
    },
  },
  {
    name: 'cathedral',
    seconds: 1.5,
    path: world('moment=sunset&weather=clear'),
    opening: day,
    prepare: at(20.2, [4, 7, 10]),
    rig: {
      shake: 0.3,
      keys: [
        key(0, [0.2, 4.9, 16.4], [6.4, 8, 5], 64, -0.03),
        key(1.5, [-1.6, 12.6, 14.6], [7.2, 9.6, 4], 56, 0.03),
      ],
    },
    tall: { calm: 0.6, shutter: 1 },
  },
  {
    name: 'tower',
    seconds: 1,
    path: world('moment=sunrise&weather=clear'),
    opening: day,
    prepare: at(8, [47, 10, -88]),
    rig: {
      whip: [0, 0.9],
      keys: [
        key(0, [56, 5.5, -79.5], [47.4, 10.5, -88.2], 58, 0.05),
        key(1, [44.6, 16.5, -78.5], [47.4, 12.5, -88.2], 58, -0.05),
      ],
    },
  },
  {
    name: 'inditex',
    seconds: 1,
    path: world('moment=midday&weather=clear'),
    opening: day,
    prepare: at(11, [-15, 6, -30]),
    shutter: 1,
    rig: {
      whip: [-0.6, 0],
      shake: 0.2,
      keys: [
        key(0, [-24.4, 5.6, -13.6], [-15, 6, -28], 52, 0.03),
        key(1, [-23.6, 5.9, -14.6], [-14.6, 6.2, -28.6], 50, -0.01),
      ],
    },
  },
  {
    name: 'plexus',
    seconds: 1,
    path: world('moment=midday&weather=clear'),
    opening: day,
    prepare: at(10.4, [26, 6, 8]),
    shutter: 1,
    rig: {
      shake: 0.2,
      keys: [
        key(0, [19.4, 4.9, 15.6], [27.4, 6.3, 8], 58, -0.05),
        key(1, [23.4, 5.4, 14.6], [27.6, 6.5, 8], 52, 0.03),
      ],
    },
  },
];

/** Three, the village and its people. */
const people: readonly Shot[] = [
  {
    // Over the silos, along the houses and out by the road
    name: 'village',
    seconds: 3,
    path: world('moment=midday&weather=clear'),
    opening: day,
    prepare: at(19.2, [46, 5, -11]),
    rig: {
      shake: 0.5,
      keys: [
        key(0, [33.4, 9.4, -7.4], [42.4, 6.2, -16.4], 58, 0.05),
        key(1.4, [42.6, 6, -6.4], [48.2, 6, -12.6], 62, -0.03),
        key(3, [51.8, 5.3, -7.6], [58, 6, -12.4], 60, 0.02),
      ],
    },
    tall: { calm: 0.8, shutter: 1 },
  },
  {
    name: 'salon',
    seconds: 1,
    path: world('moment=midday&weather=clear'),
    opening: day,
    prepare: at(18.6, [38.8, 5, -24]),
    rig: {
      shake: 0.5,
      keys: [
        key(0, [36.7, 5.3, -20.3], [39.1, 5.75, -24], 50, -0.03),
        // Round to the side where both are seen, who cuts and who waits
        key(1, [35.9, 5.4, -21.7], [39.7, 5.8, -23.9], 44, 0.01),
      ],
    },
    // Who cuts, and not the sign
    tall: {
      rig: {
        shake: 0.5,
        keys: [
          key(0, [37, 5.3, -20.6], [40.75, 5.35, -23.5], 50, -0.03),
          key(1, [36.2, 5.4, -21.7], [41, 5.4, -23.3], 42, 0.01),
        ],
      },
    },
  },
  {
    // The blue hour, for a blue light
    name: 'forge',
    seconds: 1.5,
    path: world('moment=sunset&weather=clear'),
    opening: day,
    async prepare(film) {
      await at(21.7, [39, 5, -12])(film);
      await untilHeWelds(film, 1.6);
    },
    rig: {
      shake: 0.8,
      keys: [
        key(0, [36.8, 5.05, -8.9], [39.4, 5.3, -12.1], 48, 0.05),
        key(1.5, [38, 4.9, -9.7], [39.5, 5.25, -12.1], 46, -0.03),
      ],
    },
    tall: {},
  },
  {
    name: 'letters',
    seconds: 1.5,
    path: world('moment=sunset&weather=clear'),
    opening: day,
    prepare: at(20.6, [-6, 11, -55]),
    async act(film, _seconds, isMoment) {
      const pushed = pushes.find(([time]) => isMoment(time));
      if (pushed) await film.press(...pushed[1]);
    },
    rig: {
      shake: 0.8,
      keys: [
        key(0, [-19.5, 9.8, -48.5], [-10, 11.2, -57.4], 62, -0.05),
        key(1.5, [-9.5, 9.7, -47], [-2, 11, -55.6], 62, 0.04),
      ],
    },
    tall: {},
  },
  {
    name: 'copita',
    seconds: 1.5,
    path: world('moment=midday&weather=clear'),
    opening: day,
    prepare: at(18.9, [38, 5, -2]),
    pace: () => 0.6,
    shutter: 1,
    async rig(film) {
      // Until she is in the middle of her lap, with the brothers at their game behind
      await film.brothers('game');
      await until(film, ['copita'], ([x, , z]) => x < 34.6 && z < -2);
      return {
        on: { who: 'copita', ahead: 'south', soft: 0.06 },
        shake: 0.6,
        keys: [
          key(0, [1.25, 0.2, 0.5], [-0.2, 0.36, 0], 66, -0.08),
          key(1.5, [0.5, 0.26, 1.05], [0, 0.36, 0], 62, 0.05),
        ],
      };
    },
    tall: {},
  },
  {
    name: 'horns',
    seconds: 1.5,
    path: world('moment=midday&weather=clear'),
    opening: day,
    async prepare(film) {
      await at(18.7, [36.6, 5, 0.1])(film);
      await film.brothers('horns');
      await film.standAt([36.4, 5.4, 4]);
      await film.wait(2.1);
    },
    shutter: 1,
    rig: {
      shake: 0.3,
      keys: [
        key(0, [35.6, 5.2, 3.1], [36.7, 5.45, 0], 42, -0.02),
        key(1.5, [35.95, 5.35, 2.35], [36.7, 5.55, 0], 38, 0.02),
      ],
    },
    tall: {},
  },
  {
    // Between the legs, and then between the jumpers
    name: 'football',
    seconds: 2,
    path: world('moment=midday&weather=clear'),
    opening: day,
    prepare: playing(2.75),
    shutter: 1,
    rig: {
      shake: 0.3,
      keys: ballKeys(
        2.75,
        2,
        (part) => [34.5 - part * 0.55, 4.86 + part * 0.2, -5.7 - part * 0.55],
        50,
      ),
    },
    tall: {},
  },
  {
    name: 'plane',
    seconds: 1,
    path: world('moment=midday&weather=clear'),
    opening: day,
    prepare: playing(5.05),
    shutter: 1,
    rig: {
      shake: 0.4,
      keys: [
        key(0, [34.1, 4.85, -4.9], [33.35, 5.5, -7.8], 46, 0.05),
        key(1, [34.4, 4.95, -4.7], [34.1, 5.5, -7.2], 50, -0.03),
      ],
    },
  },
  {
    name: 'keep-ups',
    seconds: 1,
    path: world('moment=midday&weather=clear'),
    opening: day,
    prepare: playing(11.2),
    shutter: 1,
    rig: {
      shake: 0.3,
      keys: [
        key(0, [33.75, 4.8, -5.75], [32.8, 5.3, -7.6], 48, -0.04),
        key(1, [33.45, 4.9, -5.6], [32.8, 5.35, -7.6], 46, 0.03),
      ],
    },
  },
  {
    name: 'hose',
    seconds: 1,
    path: world('moment=midday&weather=clear'),
    opening: day,
    async prepare(film) {
      await at(18.4, [49, 5, -9])(film);
      await film.brothers('hose');
      await film.standAt([49.6, 5.4, -5]);
      await film.wait(3);
    },
    rig: {
      shake: 0.8,
      keys: [
        key(0, [50, 4.95, -6.9], [48.75, 5.9, -9.85], 58, 0.04),
        key(1, [49.6, 5, -7.4], [48.75, 5.8, -9.85], 54, -0.02),
      ],
    },
  },
  {
    name: 'cows',
    seconds: 1,
    path: world('moment=midday&weather=clear'),
    opening: woods,
    prepare: at(10.4, [63.8, 5, -1.4], 11),
    rig: {
      whip: [0, -0.9],
      shake: 0.5,
      keys: [
        key(0, [65.6, 5.1, -5.2], [63.9, 5.2, -3.1], 58, 0.05),
        key(1, [65.1, 5.15, -5.1], [63.9, 5.25, -3.1], 50, 0),
      ],
    },
  },
  {
    name: 'seller',
    seconds: 1,
    path: world('moment=midday&weather=clear'),
    opening: woods,
    prepare: at(11.4, [17.9, 5, 2.2]),
    rig: {
      whip: [0.9, 0],
      shake: 0.5,
      keys: [
        key(0, [14.6, 5.1, 6.4], [18, 5, 2.2], 44, -0.03),
        key(1, [15.6, 5.1, 5.6], [18, 5.05, 2.2], 42, 0.02),
      ],
    },
  },
  {
    name: 'antenna',
    seconds: 1,
    path: world('moment=sunrise&weather=clear'),
    opening: day,
    prepare: at(8.2, [78, 18, 42]),
    rig: {
      shake: 0.3,
      keys: [
        key(0, [72, 14.6, 53], [78, 19, 42.4], 56, 0.05),
        key(1, [69.4, 16.4, 48], [78, 19.4, 42.4], 52, -0.03),
      ],
    },
  },
  {
    name: 'mars',
    seconds: 1,
    path: world('moment=midday&weather=clear'),
    opening: day,
    async prepare(film) {
      // He has just seen somebody, and his hand is going up
      await at(18.8, [79, 14, 48], 0.4)(film);
      await film.standAt([77, 15, 50.6]);
    },
    rig: {
      whip: [-0.9, 0],
      shake: 0.5,
      keys: [
        key(0, [77.1, 14.2, 50.5], [78.9, 14.7, 48], 46, 0.05),
        key(1, [77.5, 14.3, 49.9], [78.95, 14.75, 48], 44, -0.02),
      ],
    },
  },
  {
    name: 'toast',
    seconds: 1,
    path: world('moment=sunset&weather=clear'),
    opening: day,
    prepare: at(20.3, [-9.4, 3, 29]),
    rig: {
      shake: 0.6,
      keys: [
        key(0, [-7.3, 2.75, 30.9], [-9.7, 2.65, 29.4], 50, -0.05),
        key(1, [-7.9, 2.7, 30.5], [-9.9, 2.65, 29.4], 48, 0.02),
      ],
    },
  },
];

/** Four, somebody asks. The film holds its breath. */
const asked: Asking = {
  question: '¿Quién es Borja?',
  answer:
    'Software Architect y AI Builder en Inditex. Es de Frades, Galicia, y curioso de serie: primero entiende el problema y luego elige la solución.',
  presses: 1.1,
  // She thinks for long enough for the light to go over her words
  answers: 2.5,
  says: 1.2,
  marks: ['Software Architect y AI Builder en Inditex', 'Frades, Galicia', 'curioso de serie'],
};
const jen = askJen(asked);
const words: readonly Shot[] = [
  {
    name: 'phone-home',
    seconds: 2,
    path: '/es',
    opening: { ...phone, isHeld: true, storage: { visit: '["offered"]' } },
    async prepare(film) {
      await film.wait(1.2);
    },
    page: [{ at: 0, x: 0.5, y: 0.5, wide: 1 }],
  },
  {
    name: 'phone-map',
    seconds: 2,
    isTogether: true,
    path: world('moment=sunset&weather=clear'),
    opening: phone,
    async prepare(film) {
      await film.page.getByRole('button', { name: 'Recoger la ficha' }).click();
      await film.wait(2);
    },
    async act({ page }, seconds) {
      await page.evaluate((turned) => {
        const view = { x: 4, y: 4, z: 0, distance: 330 - turned * 90 };
        window.filmSet.look({ ...view, azimuth: -0.5 + turned * 0.6, elevation: 0.7 });
      }, seconds / 2);
    },
    page: [{ at: 0, x: 0.5, y: 0.5, wide: 1 }],
  },
  {
    name: 'phone-jen',
    seconds: 2,
    isTogether: true,
    path: '/es/about',
    opening: { ...phone, theme: 'dark' },
    prepare: (film) => askJen({ ...asked, presses: -1, answers: 0.2, says: 1.4 }).prepare(film),
    act: (film, seconds, isMoment) =>
      askJen({ ...asked, presses: -1, answers: 0.2, says: 1.4 }).act(film, seconds, isMoment),
    page: [{ at: 0, x: 0.5, y: 0.5, wide: 1 }],
  },
  {
    name: 'jen',
    seconds: 6,
    path: '/es/about',
    opening: { day: summer, theme: 'dark', zoom: 1.6, sharper: 2 },
    prepare: jen.prepare,
    act: jen.act,
    // Closer and closer, until there is only what she says about him
    page: [
      { at: 0, x: 0.42, y: 0.58, wide: 0.84 },
      { at: 1.1, x: 0.4, y: 0.58, wide: 0.8 },
      { at: 2.3, x: 0.26, y: 0.45, wide: 0.5 },
      { at: 6, x: 0.25, y: 0.43, wide: 0.44 },
    ],
    tall: {
      // As wide as a phone, and as tall as the film
      opening: { ...phone, theme: 'dark', zoom: 1080 / 390, sharper: 1.5 },
      async prepare(film) {
        await jen.prepare(film);
        // It is under the sheet, and in some frames the browser painted it on top
        await film.page.addStyleTag({
          content: 'nav[class*="pages"] { visibility: hidden !important; }',
        });
      },
      page: [
        // A bit closer, and no more: what she says goes from one side to the other
        { at: 0, x: 0.5, y: 0.5, wide: 1 },
        { at: 6, x: 0.5, y: 0.515, wide: 0.965 },
      ],
    },
  },
];

/** Five, the night. */
const dark: readonly Shot[] = [
  {
    name: 'nightfall',
    seconds: 2,
    path: world('moment=midday&weather=clear'),
    opening: woods,
    prepare: at(16.6, [4, 8, 8]),
    async act(film, seconds) {
      await film.sky({ hour: 16.6 + (seconds / 2) * 5.2, weather: 'clear' });
    },
    rig: {
      keys: [
        key(0, [-58, 30, 78], [6, 3, -2], 42, 0.04),
        key(2, [-30, 21, 70], [12, 4, -10], 48, -0.03),
      ],
    },
    tall: {},
  },
  {
    name: 'lp45',
    seconds: 2.5,
    path: '/es/world/lp45?moment=sunset&weather=clear',
    opening: night,
    async prepare(film) {
      await film.sky({ hour: 19.5, weather: 'clear' });
      await film.wait(1);
      await film.sky({ hour: 22.8, weather: 'clear' });
      await film.wait(1);
    },
    rig: {
      shake: 0.4,
      keys: [
        key(0, [30.6, 4.75, -13.6], [26.6, 5.8, -20], 60, -0.05),
        key(2.5, [27.4, 5.1, -14.8], [26.2, 6.7, -20.2], 60, 0.04),
      ],
    },
    tall: {},
  },
  {
    name: 'fiesta',
    seconds: 1.5,
    path: '/es/world/fiesta?moment=night&weather=clear',
    opening: night,
    prepare: at(23.2, [79, 6, -27]),
    shutter: 1,
    rig: {
      shake: 0.4,
      keys: [
        key(0, [79.4, 5.3, -22.4], [79.9, 6.9, -30.4], 64, 0.05),
        key(1.5, [79.7, 7.6, -23.6], [80, 7, -31], 62, -0.03),
      ],
    },
    tall: {},
  },
  {
    name: 'bonfires',
    seconds: 1,
    path: world('festival=san-juan'),
    opening: night,
    prepare: at(23.4, [35, 2, -81.5]),
    shutter: 1,
    rig: {
      shake: 0.4,
      keys: [
        key(0, [28.4, 1.3, -78.6], [35.2, 1.9, -81.8], 54, -0.05),
        key(1, [31, 1.4, -79.2], [35, 2, -81.8], 54, 0.04),
      ],
    },
  },
  {
    name: 'christmas',
    seconds: 1,
    path: world('festival=christmas'),
    opening: { day: winter, theme: 'dark' },
    prepare: at(21, [-11.5, 6, 49.5]),
    rig: {
      whip: [0, 0.9],
      keys: [
        from({ ...festivalsOnMap.christmas.wide, distance: 27 }, 0, 42),
        from({ ...festivalsOnMap.christmas.wide, distance: 19, azimuth: -0.82 }, 1, 46),
      ],
    },
  },
  {
    name: 'duel',
    seconds: 2,
    path: world('secret=swords'),
    opening: night,
    async prepare(film) {
      await at(23, [32.8, 5, -6.9])(film);
      await film.brothers('duel');
      await film.wait(1.1);
    },
    pace: () => 0.78,
    shutter: 1,
    rig: {
      whip: [-0.5, 0],
      shake: 0.3,
      keys: [
        key(0, [30.3, 5, -3.7], [32.8, 5.6, -6.9], 46, -0.05),
        key(1, [32.3, 5.1, -3], [32.75, 5.55, -6.9], 44, 0.02),
        key(2, [34.3, 5.25, -3.5], [32.7, 5.55, -6.9], 44, 0.04),
      ],
    },
    tall: { calm: 0.7, pace: () => 0.5 },
  },
  {
    // Cows. Here there are always cows
    name: 'over-the-cows',
    seconds: 1,
    path: world('secret=bikes'),
    opening: night,
    // With some light left, or who takes off is a shadow over a black sky
    prepare: riding(secondOf(marks.takesOff) - 0.1, 'bikes:0', 22.4),
    shutter: 1,
    rig: {
      shake: 0.5,
      keys: [
        key(0, [-16.9, 3.3, 3.6], [-14.3, 4.1, 7.4], 62, 0.05),
        key(1, [-16.9, 3.3, 3.4], [-13.9, 6.1, 4.6], 62, -0.04),
      ],
    },
  },
  {
    name: 'bikes',
    seconds: 2,
    path: world('secret=bikes'),
    opening: longNight,
    prepare: riding(secondOf(marks.moon) - 0.42),
    pace: () => 0.45,
    // Black wheels that turn over a white moon are a flicker, unless they leave a trail
    shutter: 1,
    rig: { keys: acrossTheMoon(2) },
    // The moon has to be whole in a frame that is narrow
    tall: { rig: { keys: acrossTheMoon(2, 1.95) } },
  },
  {
    name: 'goodbye',
    seconds: 1.5,
    path: world('secret=bikes'),
    opening: night,
    prepare: riding(farewell + goodbye.rises + 0.65, 'guest'),
    rig: { shake: 0.2, keys: goingHome(2) },
    // Slower in a tall frame: at the end the ship would fill half of it, with its windows on and off
    tall: { pace: () => 0.58, rig: { shake: 0.2, keys: goingHome(2, 0.58) } },
  },
];

/** Six, what nobody announces, one after another. */
const secrets: readonly Shot[] = [
  {
    name: 'granary',
    seconds: 2,
    path: world('secret=granary'),
    opening: woods,
    async prepare(film) {
      await at(18.1, [68, 6, -25])(film);
      await film.press(68.2, 7.3, -25.4);
      await film.wait(1.5);
    },
    rig: {
      shake: 0.7,
      keys: [
        key(0, [66.4, 6.75, -23.5], [68.2, 7.4, -25.6], 78, 0.06),
        key(2, [66.5, 6.7, -23.3], [68.2, 9, -25.6], 80, -0.07),
      ],
    },
    tall: {},
  },
  {
    name: 'corn',
    seconds: 1.5,
    path: world('secret=granary'),
    opening: woods,
    async prepare(film) {
      await at(18.1, [68, 6, -25])(film);
      await film.press(68.2, 7.3, -25.4);
      await film.wait(4.95);
    },
    rig: {
      shake: 1,
      keys: [
        key(0, [71.1, 6.2, -23.6], [68.3, 8.3, -25.7], 74, -0.06),
        key(1.5, [70.7, 6.25, -23], [68.2, 8.2, -25.8], 70, 0.03),
      ],
    },
    tall: {},
  },
  {
    name: 'chase',
    seconds: 2,
    path: world('secret=torc'),
    opening: day,
    prepare: takeTheTorc(4.3),
    rig: {
      on: { who: 'explorer', ahead: 'south', soft: 0.09 },
      shake: 1.7,
      keys: [
        key(0, [2.3, 0.75, 0.5], [-1.4, 0.7, 0], 58, 0.05),
        key(2, [1.7, 0.6, 0.35], [-1.4, 0.7, 0], 62, -0.06),
      ],
    },
    tall: {},
  },
  {
    name: 'leap',
    seconds: 1.5,
    path: world('secret=torc'),
    opening: day,
    prepare: takeTheTorc(7.5),
    pace: slowly(0.25, 0.95, 0.42),
    rig: {
      shake: 0.8,
      keys: [
        key(0, [-22.5, 3.85, 14.9], [-25.6, 5.5, 16.2], 60, -0.05),
        key(1.5, [-22.3, 3.9, 15.6], [-24.9, 4.6, 17], 58, 0.04),
      ],
    },
  },
  {
    name: 'octopus',
    seconds: 1,
    path: world('secret=octopus'),
    opening: day,
    prepare: at(20.4, [-72, 2, 17], 6.4),
    rig: {
      shake: 1.2,
      keys: [
        key(0, [-66.4, 1.3, 25], [-72.2, 2.8, 17], 58, 0.06),
        key(1, [-67.4, 0.9, 24.2], [-72.2, 3.2, 17], 58, -0.05),
      ],
    },
  },
  {
    name: 'crane',
    seconds: 2,
    path: world('secret=crane'),
    opening: day,
    async prepare(film) {
      await at(21, [-43.7, 2, -5.5])(film);
      await film.press(-43.75, 2.35, -5.55);
      await film.wait(0.25);
    },
    pace: slowly(0.35, 1.45, 0.28),
    rig: {
      keys: [
        key(0, [-39.9, 2, -1.2], [-43.6, 2.5, -5.5], 27, 0.02),
        key(2, [-40.6, 1.9, -1], [-43.7, 2.7, -5.5], 25, -0.02),
      ],
    },
    tall: {},
  },
  {
    name: 'dinoseto',
    seconds: 1.5,
    path: world('secret=dinoseto'),
    opening: woods,
    async prepare(film) {
      await at(17.4, [-13.4, 4, 56])(film);
      await film.standAt([-15.7, 4.4, 58.3]);
      await film.press(-13.42, 3.9, 55.95);
      await film.wait(3.1);
    },
    rig: {
      shake: 2.2,
      keys: [
        key(0, [-15.9, 4.35, 58.5], [-13.9, 4.75, 56.4], 54, 0.05),
        key(1.5, [-15.5, 4.4, 58], [-13.9, 4.85, 56.4], 64, -0.07),
      ],
    },
    tall: {},
  },
  {
    name: 'tractor',
    seconds: 2,
    path: world('secret=tractor'),
    opening: { day: autumn, theme: 'dark' },
    async prepare(film) {
      await at(22.4, [46, 5, -7])(film);
      await film.press(39.7, 5.2, -6.55);
      await film.wait(2.85);
    },
    rig: {
      shake: 1.2,
      keys: [
        // It is gone some metres before the camera: its light must never fill the picture and go out at once
        key(0, [62.6, 4.9, -8.9], [46, 5.4, -7.6], 30, 0.05),
        key(1.2, [63, 4.9, -8.9], [54, 5.6, -7.6], 48, -0.02),
        key(2, [63.3, 5.05, -8.9], [54, 5.5, -7.5], 52, 0.02),
      ],
    },
    tall: {},
  },
];

/** Seven, whose it is, and the whole of it, without a cut. */
const last: readonly Shot[] = [
  {
    // He says hello, and the camera goes up and up until there is only the country, with its lights on
    name: 'farewell',
    seconds: 10,
    path: world('moment=sunset&weather=clear'),
    opening: day,
    async prepare(film) {
      await at(22.1, [36.6, 5, 0.1])(film);
      // His brother has other things to do today, and he does not go for a walk
      await film.brothers('away');
      await film.standAt([36.1, 5.4, 4]);
      // Copita goes by, and then he has the square for himself
      await film.wait(1.7);
    },
    shutter: 1,
    rig: {
      shake: 0.15,
      keys: [
        key(0, [35.6, 5.25, 3.1], [36.7, 5.4, 0.1], 40, 0.01),
        key(1.6, [35.4, 5.45, 3.5], [36.7, 5.45, 0.1], 41, 0),
        // Up before going away: from near, the white roofs that go by under it are flashes
        key(3.6, [35.5, 14, 9], [36, 5, -1.5], 42, 0),
        key(6, [33, 31, 29], [32, 5, -4], 42, 0),
        key(8, [-6, 43, 80], [18, 7, 0], 40, 0),
        key(10, [-52, 52, 138], [6, 10, 4], 37, 0),
      ],
    },
    // In a narrow frame it has to go farther for the country to fit
    tall: {
      rig: {
        shake: 0.15,
        keys: [
          key(0, [35.6, 5.25, 3.3], [36.7, 5.35, 0.1], 44, 0.01),
          key(1.6, [35.4, 5.45, 3.7], [36.7, 5.4, 0.1], 45, 0),
          key(3.4, [35, 14, 10], [36, 5, -1.5], 46, 0),
          key(5.4, [28, 34, 36], [31, 5, -3], 46, 0),
          key(7.6, [-12, 66, 108], [16, 5, 0], 46, 0),
          key(10, [-62, 112, 190], [2, 3, -2], 46, 0),
        ],
      },
    },
  },
];

/** Everything that has been filmed. What is not in the cut stays here, for another one. */
export const takes: readonly Shot[] = [
  ...cold,
  ...country,
  ...people,
  ...words,
  ...dark,
  ...secrets,
  ...last,
];

/** The cut: which ones, in which order, and how many seconds of each one on a computer and on a phone. */
const cut: readonly (readonly [name: string, wide: number, tall?: number])[] = [
  ['opening', 10, 10],
  ['skim', 2, 2],
  ['speedboat', 2, 2],
  ['whale', 1.5, 1.5],
  ['rande', 2],
  ['both', 2, 2],
  ['hello', 1, 1],
  ['cathedral', 1.5, 1.5],
  ['tower', 1],
  ['inditex', 1],
  ['village', 2, 2],
  ['forge', 1],
  ['letters', 1.5, 1.5],
  ['copita', 1, 1],
  ['horns', 1],
  ['football', 1.5, 1.5],
  ['jen', 6, 6],
  ['nightfall', 2, 2],
  ['lp45', 1.5, 1.5],
  ['fiesta', 1.5, 1],
  ['christmas', 1],
  ['duel', 2, 1.5],
  ['bikes', 2, 2],
  ['goodbye', 2, 2],
  ['granary', 1.5, 1.5],
  ['chase', 1.5, 1.5],
  ['crane', 1.5, 1.5],
  ['dinoseto', 1.5, 1.5],
  ['tractor', 2, 2],
  ['farewell', 10, 10],
];

export const shots: readonly Shot[] = cut.map(([name, seconds, onPhone]) => {
  const take = takes.find((one) => one.name === name);
  if (!take) throw new Error(`Nobody has filmed ${name}`);
  const lasts = Object.assign({}, take, { seconds, tall: undefined });
  if (onPhone === undefined) return lasts;
  return Object.assign(lasts, { tall: Object.assign({}, take.tall, { seconds: onPhone }) });
});
