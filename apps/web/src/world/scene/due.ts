/** What the next drawing has to do. Everybody asks for it, and only the loop does it. */
export interface Due {
  /** Something is not as it was when it was drawn. */
  picture: boolean;
  /** Something that casts a shadow is not where it was. */
  shadows: boolean;
  /** When something big moved for the last time: the camera, a scene, a piece that lands. In milliseconds. */
  readonly lastMove: number;
  /** Something big has moved: it is drawn, and it is not yet time to rest. */
  stir(now: number): void;
}

export function createDue(): Due {
  let lastMove = 0;
  const due: Due = {
    picture: true,
    shadows: true,
    get lastMove() {
      return lastMove;
    },
    stir(now) {
      due.picture = true;
      lastMove = now;
    },
  };
  return due;
}
