import type { Group } from 'three';

/** Seconds. */
const takes = 1.3;
/** Metres. */
const comesFrom = 16;

export interface Landing {
  readonly isOn: boolean;
  /** A piece that has just arrived. It never stops being on the map: it comes down to its place. */
  add(piece: Group): void;
  /** True when one of them has got to the ground: its shadow is where it is going to be. */
  move(elapsed: number): boolean;
}

/** The pieces that come down from the sky. Softly, and each one from its own moment. */
export function createLanding(): Landing {
  let coming: { readonly piece: Group; seconds: number }[] = [];
  return {
    get isOn() {
      return coming.length > 0;
    },
    add(piece) {
      piece.matrixAutoUpdate = true;
      piece.position.y = comesFrom;
      coming.push({ piece, seconds: 0 });
    },
    move(elapsed) {
      for (const one of coming) {
        one.seconds += elapsed;
        one.piece.position.y = comesFrom * (1 - Math.min(1, one.seconds / takes)) ** 3;
        one.piece.updateMatrixWorld(true);
      }
      if (!coming.some(({ seconds }) => seconds >= takes)) return false;
      coming = coming.filter(({ seconds }) => seconds < takes);
      return true;
    },
  };
}
