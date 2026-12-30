/** What time it is in Galicia, which is one hour behind the sun of its own clock. */
export interface GalicianTime {
  /** From 0 to 24, with its minutes. */
  readonly hour: number;
  /** Days since 1970, by the calendar of there. */
  readonly day: number;
  /** Hours ahead of UTC: 1 in winter and 2 in summer. */
  readonly offset: number;
}

const zone = 'Europe/Madrid';
const parts = new Intl.DateTimeFormat('en-GB', {
  timeZone: zone,
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: 'numeric',
  minute: 'numeric',
  hourCycle: 'h23',
});
export const dayInMs = 86_400_000;

export function galicianTime(now: Date): GalicianTime {
  const read = Object.fromEntries(
    parts.formatToParts(now).map(({ type, value }) => [type, Number(value)]),
  );
  const { year = 1970, month = 1, day = 1, hour = 0, minute = 0 } = read;
  const there = Date.UTC(year, month - 1, day, hour, minute);
  return {
    hour: hour + minute / 60,
    day: Math.floor(there / dayInMs),
    offset: Math.round((there - now.getTime()) / 3_600_000),
  };
}

/** The same moment for the rest of the world, in seconds since 1970. */
export const momentOf = ({ day, hour, offset }: GalicianTime): number =>
  (day * 24 + hour - offset) * 3600;

const latitude = (42.9 * Math.PI) / 180;
const longitude = -8.5;

export interface Daylight {
  readonly rises: number;
  readonly sets: number;
}

/** When the sun comes up and goes down over Santiago, by the clock. Right to a few minutes. */
export function daylightOf(day: number, offset: number): Daylight {
  const ofYear = (day - Date.UTC(new Date(day * dayInMs).getUTCFullYear(), 0, 1) / dayInMs) % 366;
  const turn = (Math.PI * 2 * (284 + ofYear + 1)) / 365;
  const tilt = ((23.44 * Math.PI) / 180) * Math.sin(turn);
  // The sun is up a bit before geometry says so: the air bends its light
  const cosine =
    (Math.sin(-0.0145) - Math.sin(latitude) * Math.sin(tilt)) /
    (Math.cos(latitude) * Math.cos(tilt));
  const half = (Math.acos(cosine) * 12) / Math.PI;
  const slant = (Math.PI * 2 * (ofYear - 80)) / 365;
  const drift = (9.87 * Math.sin(2 * slant) - 7.53 * Math.cos(slant) - 1.5 * Math.sin(slant)) / 60;
  const noon = 12 + offset - longitude / 15 - drift;
  return { rises: noon - half, sets: noon + half };
}

export interface Light {
  /** From night to day. */
  readonly day: number;
  /** The low sun of the evening. */
  readonly gold: number;
  /** The minutes round the sunrise and after the sunset. */
  readonly pink: number;
  /** Where the sun is on its way: 0 where it comes up, 1 where it goes down. */
  readonly course: number;
  /** Where the moon is on its own: 0 at nightfall, 1 at dawn. */
  readonly nightCourse: number;
}

/** The colours of a day that comes up at 7.2 and goes down at 20.2: hour, day, gold and pink. */
const colours: readonly (readonly [number, number, number, number])[] = [
  [0, 0, 0, 0],
  [5.6, 0, 0, 0],
  [6.8, 0.3, 0.4, 1],
  [7.8, 0.56, 0.62, 0.8],
  [9.3, 0.92, 0.2, 0.3],
  [12, 1, 0, 0],
  [16.4, 1, 0.1, 0],
  [18.6, 0.74, 0.7, 0],
  [19.8, 0.48, 1, 0],
  [20.7, 0.17, 0.24, 0.9],
  [22, 0, 0, 0],
  [24, 0, 0, 0],
];
const usual: Daylight = { rises: 7.2, sets: 20.2 };
const twilight = 1.3;

const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;
const clamp = (value: number) => Math.min(1, Math.max(0, value));

/** The same moment of the usual day: midsummer and midwinter have the same dawn, at another hour. */
function usualHour(hour: number, { rises, sets }: Daylight): number {
  const marks = [
    [0, 0],
    [rises - twilight, usual.rises - 1.8],
    [rises, usual.rises],
    [sets, usual.sets],
    [sets + twilight, usual.sets + 1.8],
    [24, 24],
  ] as const;
  const next = Math.max(
    1,
    marks.findIndex(([mark]) => mark >= hour),
  );
  const [from, to] = [marks[next - 1], marks[next]];
  if (!from || !to) return hour;
  return mix(from[1], to[1], (hour - from[0]) / (to[0] - from[0]));
}

export function lightAt(hour: number, daylight: Daylight): Light {
  const at = usualHour(hour, daylight);
  const next = Math.max(
    1,
    colours.findIndex(([mark]) => mark >= at),
  );
  const from = colours[next - 1] ?? colours[0];
  const to = colours[next] ?? from;
  if (!from || !to) return { day: 1, gold: 0, pink: 0, course: 0.5, nightCourse: 0 };
  const amount = to[0] === from[0] ? 0 : (at - from[0]) / (to[0] - from[0]);
  return {
    day: mix(from[1], to[1], amount),
    gold: mix(from[2], to[2], amount),
    pink: mix(from[3], to[3], amount),
    course: clamp((at - usual.rises + 0.6) / (usual.sets - usual.rises + 0.6)),
    nightCourse: clamp(((at < 12 ? at + 24 : at) - 19.6) / 12),
  };
}

/**
 * Towards where the moon is at a moment of its way. From the general view one looks to the north-east,
 * so it goes along the sea of the north, low.
 */
export function moonAt(nightCourse: number): { x: number; y: number; z: number } {
  const way = mix(0.4, 0.74, nightCourse);
  const height = 0.026 + 0.03 * Math.sin(nightCourse * Math.PI);
  return {
    x: Math.sin(way) * Math.cos(height),
    y: Math.sin(height),
    z: -Math.cos(way) * Math.cos(height),
  };
}

const soft = (from: number, to: number, value: number) => {
  const part = clamp((value - from) / (to - from));
  return part * part * (3 - 2 * part);
};

/**
 * Towards where the sun is seen, which is not where its light comes from: that one is always in the south, behind
 * whoever looks, and high enough for nobody to see it. As the moon does, it goes low over the sea of the north, from
 * the right to the left, and goes down where the map says that the west is.
 */
export function sunAt(course: number): { x: number; y: number; z: number } {
  const way = mix(0.82 - 0.5 * course, -0.67, soft(0.74, 0.93, course));
  const isUp = soft(-0.01, 0.1, course) * (1 - soft(0.93, 1.02, course));
  const height = -0.03 + 0.074 * isUp;
  return {
    x: Math.sin(way) * Math.cos(height),
    y: Math.sin(height),
    z: -Math.cos(way) * Math.cos(height),
  };
}

/** From one new moon, 0, to the next, 1. */
export function moonPhase(day: number, hour: number): number {
  const knownNewMoon = 10_962.76;
  const month = 29.530588853;
  const phase = ((day + hour / 24 - knownNewMoon) / month) % 1;
  return (phase + 1) % 1;
}
