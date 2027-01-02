import { secretViews } from '@bpaz/map-data';

import { clashes } from './duel.ts';
import { knocks } from './game.ts';
import {
  lightsAt,
  type NightGuestId,
  nightPlaces,
  nightTakes,
  riderAt,
  saucerAt,
} from './night.ts';
import {
  type CreatureId,
  dolphinsAt,
  nautilusAt,
  needs,
  octopusAt,
  waterOf,
  whaleAt,
  whenCalled,
} from './sea-creatures.ts';

/** How often a scene is looked at to find its best moment, in seconds. */
const every = 0.1;

/** The moment of a scene when there is more of something than in any other. */
export function bestOf(lasts: number, howMuch: (seconds: number) => number): number {
  let [best, most] = [0, -Infinity];
  for (let step = 0; step * every < lasts; step++) {
    const much = howMuch(step * every);
    if (much > most) [best, most] = [step * every, much];
  }
  return best;
}

interface OnTheMap {
  readonly x: number;
  readonly z: number;
}
const apart = (one: OnTheMap, other: OnTheMap) => Math.hypot(one.x - other.x, one.z - other.z);

/** How long each scene is, and how much there is to see of it. */
const scenes: Readonly<
  Record<CreatureId | NightGuestId, readonly [lasts: number, howMuch: (seconds: number) => number]>
> = {
  // Its breath, with all of its back out
  whale: [needs.whale.lasts, (seconds) => whaleAt(seconds)?.blow ?? 0],
  // All of them in the air, and where they are looked for
  dolphins: [
    needs.dolphins.lasts,
    (seconds) => {
      const out = dolphinsAt(seconds).filter(({ isOut }) => isOut).length;
      const at = waterOf(whenCalled.dolphins, seconds);
      return out - apart(at, secretViews.dolphins.wide) / 10;
    },
  ],
  octopus: [needs.octopus.lasts, (seconds) => octopusAt(seconds)?.y ?? -Infinity],
  // Up, and in the middle of where who has come for it looks
  nautilus: [
    needs.nautilus.lasts,
    (seconds) => {
      const pose = nautilusAt(seconds);
      return pose?.isUp ? -apart(pose, secretViews.nautilus.wide) : -Infinity;
    },
  ],
  // Half of the way up, with the cow in the light
  saucer: [
    nightTakes.saucer,
    (seconds) => {
      const { beam = 0, cow = null } = saucerAt(seconds) ?? {};
      return cow === null ? 0 : beam - Math.abs(cow - 2.6) / 10;
    },
  ],
  moon: [nightTakes.moon, (seconds) => -Math.abs(riderAt(seconds)?.across ?? Infinity)],
  // All the lights on the footbridge, round where they are looked for
  lights: [
    nightTakes.lights,
    (seconds) => {
      const lit = lightsAt(seconds).filter((light) => light !== null);
      return lit.length - lit.reduce((sum, one) => sum + apart(one, nightPlaces.lights), 0) / 100;
    },
  ],
};

/**
 * At which second of their scene somebody is when nothing moves. Who asks for less movement and goes to see a secret finds
 * it as in its best photograph, and not an empty sea.
 */
export const portraitOf = (who: CreatureId | NightGuestId): number => bestOf(...scenes[who]);

/** And the two brothers: the ball in the air, the swords about to meet, and both of them looking up. */
export const portraitOfBrothers = {
  game: (knocks[1]?.[0] ?? 0) + 0.3,
  duel: clashes[3] - 0.2,
  stars: 8,
} as const;
