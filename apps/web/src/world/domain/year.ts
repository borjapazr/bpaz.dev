import type { FestivalId } from '@bpaz/contracts';

import { dayInMs } from './hours.ts';

const dayOf = (year: number, month: number, day: number) =>
  Date.UTC(year, month - 1, day) / dayInMs;

/** Easter Sunday, as days since 1970. The calculation is the one of the Gregorian calendar. */
export function easterOf(year: number): number {
  const a = year % 19;
  const [b, c] = [Math.floor(year / 100), year % 100];
  const g = Math.floor((8 * b + 13) / 25);
  const h = (19 * a + b - Math.floor(b / 4) - g + 15) % 30;
  const i = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const m = Math.floor((a + 11 * h + 22 * i) / 451);
  const n = h + i - 7 * m + 114;
  return dayOf(year, Math.floor(n / 31), (n % 31) + 1);
}

type Day = readonly [month: number, day: number];

/** The first and the last day of each one. Christmas goes over the end of the year. */
const fixed: readonly { readonly id: FestivalId; readonly from: Day; readonly to: Day }[] = [
  { id: 'san-juan', from: [6, 22], to: [6, 24] },
  { id: 'grape-harvest', from: [9, 8], to: [10, 4] },
  { id: 'samain', from: [10, 26], to: [11, 2] },
  { id: 'magosto', from: [11, 8], to: [11, 13] },
  { id: 'christmas', from: [11, 14], to: [1, 11] },
];

/** What is on the map on a day of Galicia, as days since 1970. Most of the year, nothing. */
export function festivalOn(day: number): FestivalId | null {
  const year = new Date(day * dayInMs).getUTCFullYear();
  // It moves with Easter: from the Thursday before to Ash Wednesday
  const easter = easterOf(year);
  if (day >= easter - 52 && day <= easter - 46) return 'carnival';
  const found = fixed.find(({ from, to }) => {
    const [first, last] = [dayOf(year, ...from), dayOf(year, ...to)];
    return first <= last ? day >= first && day <= last : day >= first || day <= last;
  });
  return found?.id ?? null;
}

/** The best day of each one, to see it whenever one wants. */
const bestDay: Readonly<Record<Exclude<FestivalId, 'carnival'>, Day>> = {
  'san-juan': [6, 23],
  corn: [8, 12],
  'grape-harvest': [9, 20],
  samain: [10, 31],
  magosto: [11, 11],
  christmas: [12, 20],
};

/** The day of a festival in the same year as another day. Both as days since 1970. */
export function dayFor(festival: FestivalId, today: number): number {
  const year = new Date(today * dayInMs).getUTCFullYear();
  // The Sunday before is when everybody is out
  return festival === 'carnival' ? easterOf(year) - 49 : dayOf(year, ...bestDay[festival]);
}

/** From 1, the first of January. */
export function dayOfTheYear(day: number): number {
  return day - dayOf(new Date(day * dayInMs).getUTCFullYear(), 1, 1) + 1;
}

/** The first quarter of an hour of the year, on the clocks of Galicia. */
export const isNewYear = ({
  day,
  hour,
}: {
  readonly day: number;
  readonly hour: number;
}): boolean => dayOfTheYear(day) === 1 && hour < 0.25;
