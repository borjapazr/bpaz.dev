import type { SecretId } from '@bpaz/contracts';

import type { Score, ScoreId } from './soundscape.ts';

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

export interface Stage {
  /** What has to be playing now. */
  readonly score: Score | null;
  /** The scene of a secret begins. If it is already on, nothing begins again. */
  begin(secret: SecretId): void;
  /** Whoever was looking has gone somewhere else. */
  leave(): void;
  move(elapsed: number): void;
}

/** The music of the scenes that go on in front of whoever has pressed them, with the camera in their hands. */
export function createStage(): Stage {
  let on: SecretId | null = null;
  let since = 0;
  return {
    get score() {
      const id = on && scoreOf[on];
      return id ? { id, since } : null;
    },
    begin(secret) {
      if (on === secret || scoreOf[secret] === undefined) return;
      on = secret;
      since = 0;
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
