/** Looks in a row that somebody has to be there before the sound comes back. */
const isBackAfter = 2;

export interface Attention {
  /** The page is behind another one. */
  leave(): void;
  /** They have pressed something: there is no doubt. */
  press(): void;
  /**
   * Whether somebody is there. Who has not left is, also with another window next to it. Who has left comes back when the
   * page is in front of them, `isInFront`, and stays there: it is asked now and then.
   */
  look(isInFront: boolean): boolean;
}

/**
 * A window that is seen for a moment, while somebody goes from one to another or takes a picture of the screen, is not
 * somebody who comes back. The map was behind and it said half a second of its fountain each time.
 */
export function createAttention(isHidden: boolean): Attention {
  let isAway = isHidden;
  let looks = 0;
  return {
    leave() {
      isAway = true;
      looks = 0;
    },
    press() {
      isAway = false;
    },
    look(isInFront) {
      if (!isAway) return true;
      looks = isInFront ? looks + 1 : 0;
      isAway = looks < isBackAfter;
      return !isAway;
    },
  };
}
