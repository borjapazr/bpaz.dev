import { type BoatKind, type Circuit, circuits, type Offshore } from '@bpaz/map-data';

import type { Route } from './route.ts';
import { smoothRoute } from './smooth-route.ts';

/** Where a boat is, and how it goes. */
export interface Sailing {
  readonly metres: number;
  readonly x: number;
  readonly z: number;
  /** 0 looks to the east. */
  readonly turn: number;
  /** How fast it goes, from 0 to 1, which is its usual speed. */
  readonly pace: number;
  /** How much it leans because it turns, in radians: to its right is more than zero. */
  readonly heel: number;
}

export interface Voyage {
  /** Its way, that comes back to where it begins. */
  readonly way: Route;
  /** Seconds that it takes to be where it was. */
  readonly takes: number;
  at(seconds: number): Sailing;
}

/** How often the way is measured, in metres. */
const step = 0.5;
/** A bend of four metres round is as tight as one of them can take, and there it goes at a bit over half of its speed. */
const tightest = 0.25;
const slowsDown = 0.42;
const leans = 0.05;

const shortest = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));

/** A boat that goes round and round: it slows down where it turns, and leans. */
export function createVoyage(way: Route, speed: number): Voyage {
  const count = Math.max(2, Math.round(way.length / step));
  const long = way.length / count;
  const bends = Array.from({ length: count }, (_, index) => {
    const metres = index * long;
    return shortest(way.at(metres + 2).turn - way.at(metres - 2).turn) / 4;
  });
  const paces = bends.map((bend) => 1 - slowsDown * Math.min(1, Math.abs(bend) / tightest));
  /** When it is at each one of those points. */
  const times = [0];
  for (const pace of paces) times.push((times.at(-1) ?? 0) + long / (speed * pace));
  const takes = times.at(-1) ?? 1;
  return {
    way,
    takes,
    at(seconds) {
      const now = ((seconds % takes) + takes) % takes;
      let [low, high] = [0, count];
      while (high - low > 1) {
        const middle = (low + high) >> 1;
        if ((times[middle] ?? 0) <= now) low = middle;
        else high = middle;
      }
      const [from, to] = [times[low] ?? 0, times[high] ?? takes];
      const part = to === from ? 0 : (now - from) / (to - from);
      const metres = (low + part) * long;
      const between = (all: readonly number[]) => {
        const [one = 0, other = 0] = [all[low], all[(low + 1) % count]];
        return one + (other - one) * part;
      };
      const { x, z, turn } = way.at(metres);
      const heel = Math.max(-1, Math.min(1, between(bends) / tightest)) * leans;
      return { metres, x, z, turn, pace: between(paces), heel };
    },
  };
}

export const wayOf = ({ points }: Circuit): Route =>
  smoothRoute(
    points.map(([x, z]) => [x, 0, z]),
    true,
  );

/** Somebody who is always going somewhere. */
export interface Traveller {
  readonly kind: BoatKind;
  readonly voyage: Voyage;
  /** Seconds that it goes ahead of the first one of its circuit. */
  readonly ahead: number;
}
/** Who goes along the circuits, each one with the same water in front. */
export const travellersOf = (all: readonly Circuit[] = circuits): readonly Traveller[] =>
  all.flatMap((circuit) => {
    const voyage = createVoyage(wayOf(circuit), circuit.speed);
    return circuit.boats.map((kind, index) => ({
      kind,
      voyage,
      ahead: (index / circuit.boats.length) * voyage.takes,
    }));
  });

/** Corners of the round of who works on the open sea. More would not make it rounder. */
const corners = 20;
/** The round of who does not stay in its place: it begins where it is, ahead, and comes back by its right. */
export function roundOf({ x, z, turn, sails }: Offshore): Route | null {
  if (!sails) return null;
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  const { along, across } = sails;
  return smoothRoute(
    Array.from({ length: corners }, (_, index) => {
      const angle = (index / corners) * Math.PI * 2;
      const [ahead, aside] = [Math.sin(angle) * along, (1 - Math.cos(angle)) * across];
      return [x + cos * ahead + sin * aside, 0, z - sin * ahead + cos * aside];
    }),
    true,
  );
}
