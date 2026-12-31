import type { Point3 } from '../camera.ts';

/** From half past nine until three. */
const begins = 21.5;
const ends = 3;
/** Days of the year, more or less: from Saint John to the last Sunday of September. */
const summer = { from: 172, to: 272 } as const;

/** The day whose night it is: at two in the morning it is still yesterday. */
const nightOf = (hour: number, day: number) => (hour < ends ? day - 1 : day);
const ofTheYear = (day: number) => {
  const date = new Date(day * 86_400_000);
  return day - Date.UTC(date.getUTCFullYear(), 0, 1) / 86_400_000 + 1;
};
/** The first of January of 1970 was a Thursday. */
const isSaturday = (day: number) => (((day + 4) % 7) + 7) % 7 === 6;

/** Every night of the summer, and on Saturdays the rest of the year. `day` is since 1970. */
export function isFiesta(hour: number, day: number): boolean {
  if (hour < begins && hour >= ends) return false;
  const night = nightOf(hour, day);
  const own = ofTheYear(night);
  return (own >= summer.from && own <= summer.to) || isSaturday(night);
}

/** The stage: where its middle is, how it is turned and how high its boards are. */
export const stage = { x: 80.17, y: 5.56, z: -29.56, turn: -0.12 } as const;

/** From the middle of the boards to the map: to the right of who looks at it, up and forward. */
export function onStage(east: number, up: number, south: number): Point3 {
  const [cos, sin] = [Math.cos(stage.turn), Math.sin(stage.turn)];
  return {
    x: stage.x + east * cos + south * sin,
    y: stage.y + up,
    z: stage.z - east * sin + south * cos,
  };
}

/** What the band plays is a cumbia, at so many beats a minute. Who dances and the lights go with it. */
export const tempo = 112;
/** And in a second. */
export const beat = tempo / 60;

export interface Spotlight {
  /** How much it leans to each side and forward, in radians. */
  readonly aside: number;
  readonly ahead: number;
  /** From 0 to 1. It breathes with the bar, and never goes out at once. */
  readonly power: number;
  /** Which colour of the four it is, and how much of the next one it has. */
  readonly hue: number;
}

/** One of the lamps of the truss at a moment. Two of them next to each other cross their light. */
export function spotlightAt(index: number, seconds: number): Spotlight {
  const bar = (seconds * beat) / 4;
  const way = index % 2 === 0 ? 1 : -1;
  return {
    aside: Math.sin(seconds * 0.55 + index * 0.9) * 0.42 * way,
    ahead: 0.18 + Math.sin(seconds * 0.4 + index * 1.7) * 0.24,
    power: 0.55 + 0.45 * Math.sin((bar * Math.PI) / 2 + (index % 4) * (Math.PI / 2)),
    hue: (Math.floor(bar / 4) + index) % 4,
  };
}
