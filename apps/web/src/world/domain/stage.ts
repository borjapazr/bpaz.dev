import type { SecretId } from '@bpaz/contracts';
import { secretViews } from '@bpaz/map-data';

import type { Point3 } from './camera.ts';
import { at, type Score, type ScoreId, type Source } from './soundscape.ts';

/** The music that each secret has, if it has any. The rest only say that they have been found. */
export const scoreOf: Partial<Readonly<Record<SecretId, ScoreId>>> = {
  bikes: 'ride',
  'two-magpies': 'road',
  galleon: 'galleon',
  tractor: 'eightyeight',
  torc: 'chase',
  swords: 'duel',
  dinoseto: 'awakening',
  granary: 'march',
  crane: 'balance',
  speedboat: 'race',
  whale: 'deep',
  nautilus: 'organ',
  octopus: 'kraken',
  dolphins: 'pod',
  saucer: 'visitors',
  moon: 'moonlight',
  lights: 'procession',
};

/** How many seconds of music each one has. After that, whoever presses again hears it again. */
export const scoreLasts: Readonly<Record<ScoreId, number>> = {
  ride: 40.6,
  road: 43.3,
  galleon: 29.2,
  eightyeight: 16.9,
  chase: 21,
  duel: 26.4,
  awakening: 10.4,
  march: 25.1,
  balance: 9.5,
  race: 25.3,
  deep: 23.9,
  organ: 28.5,
  kraken: 24.4,
  pod: 12.3,
  visitors: 15.9,
  moonlight: 9,
  procession: 35.5,
};

/** Nobody has to be nearer than this to hear all of it, in metres. */
const least = 5;
/** Next to where the ear is when somebody looks at a scene from its view: one moves round what one looks at. */
const roomToMove = 0.4;

/** Where the music of a scene is heard from: where one looks to see it, unless it is somewhere else this time. */
export function sceneOf(secret: SecretId, { x, y, z }: Point3 = secretViews[secret].wide): Source {
  return at(x, y, z, Math.max(least, secretViews[secret].wide.distance * roomToMove));
}

export interface Stage {
  /** What has to be playing now. */
  readonly score: Score | null;
  /** The scene of a secret begins, and where it is. If it is already on, nothing begins again. Null is in the sky. */
  begin(secret: SecretId, where?: Point3 | null): void;
  /** It goes on here. There are some who go far: whoever follows them hears it, and whoever stays too. */
  goOn(secret: SecretId, where: Point3): void;
  /** Whoever was looking has gone somewhere else. */
  leave(): void;
  move(elapsed: number): void;
}

/** The music of the scenes that go on in front of whoever has pressed them, with the camera in their hands. */
export function createStage(): Stage {
  let on: SecretId | null = null;
  let since = 0;
  let began: Source | null = null;
  let goes: Source | null = null;
  return {
    get score() {
      const id = on && scoreOf[on];
      if (!id) return null;
      return { id, since, from: began && [began, ...(goes ? [goes] : [])] };
    },
    begin(secret, where) {
      if (on === secret || scoreOf[secret] === undefined) return;
      on = secret;
      since = 0;
      began = where === null ? null : sceneOf(secret, where);
      goes = null;
    },
    goOn(secret, where) {
      if (on === secret) goes = sceneOf(secret, where);
    },
    leave() {
      on = null;
    },
    move(elapsed) {
      if (!on) return;
      since += elapsed;
      const id = scoreOf[on];
      if (!id || since > scoreLasts[id]) on = null;
    },
  };
}
