/** Below this the world looks blurred. */
export const lowestSharpness = 0.75;

const slowFrame = 0.024;
const quickFrame = 0.0175;
/** When the page itself has taken this part of the time, the card is not what is slow, and dots are only of the card. */
const isThePage = 0.4;
/** A map that is still is drawn thirty times a second. This is what each drawing has, and a bit more. */
const restingFrame = 0.042;
/** A drawing that takes this leaves time for everything else in a frame. */
const comfortable = 0.015;

/** So much slowness, and something has to give way. With less, it goes back to what is known to work. */
const tooSlow = 30;
const alreadyKnown = 8;
/** Drawings on time that prove that more dots are not too many, in motion and at rest. */
const enoughInMotion = 240;
const enoughAtRest = 45;
/**
 * How many tell how fast it goes, and what giving dots away has to win. A screen waits for its turn, so a small gain is
 * not seen: more than half of them go at once, and then they come back little by little.
 */
const watched = 40;
const worthIt = 0.85;
const givenAway = 0.64;

/**
 * A map that stumbles is watched twice: as it is, and then with fewer dots. The moment when it is slowest is almost
 * always followed by a better one, whatever is done: compared with that moment, any remedy works.
 */
interface Watch {
  readonly is: 'as-it-is' | 'with-less';
  left: number;
  /** How sharp it was, and how fast it went. */
  readonly from: number;
  readonly mean: number;
}

export interface Sharpness {
  /** Dots of the picture for each one of the page. */
  readonly now: number;
  /** What a drawing costs before anybody is looking. */
  expect(cost: number): void;
  /** What one has taken while the map moves, and how much of it has been the page and not the card. */
  move(cost: number, work?: number): void;
  /** And while it is still: it has twice the time, so it can have all its dots. */
  rest(cost: number): void;
  /** With no graphics card each dot counts, and nothing brings them back. */
  giveUp(): void;
}

/**
 * How sharp the map is drawn. A map that is still is looked at, and it is always as sharp as it can be. In motion
 * what counts is that it does not stumble, so it gives dots away, but only while that makes it faster: when all the
 * work is in the shapes and not in the dots, a blurred map stumbles the same.
 */
export function createSharpness(sharpest: number): Sharpness {
  const lowest = Math.min(sharpest, lowestSharpness);
  let level = sharpest;
  /** The one that has already moved without stumbling. */
  let good = sharpest;
  /** What a map that is still may ask for. */
  let most = sharpest;
  let mean = quickFrame;
  let slow = 0;
  let quick = 0;
  let late = 0;
  let onTime = 0;
  let patience = tooSlow;
  let proof = enoughInMotion;
  let watch: Watch | null = null;

  const watchIt = (is: Watch['is']): Watch => ({ is, left: watched, from: level, mean });

  function giveWay(): void {
    watch = watchIt('with-less');
    level = Math.max(lowest, level * givenAway);
    good = level;
    quick = 0;
  }

  function decide(seen: Watch): void {
    watch = null;
    if (seen.is === 'as-it-is') {
      // The bad moment may have gone away by itself
      if (mean > slowFrame * worthIt) giveWay();
      return;
    }
    if (mean < seen.mean * worthIt) return;
    // It was not for the dots: they come back, and it is not asked again so soon
    level = seen.from;
    good = level;
    patience = Math.min(patience * 2, tooSlow * 32);
  }

  return {
    get now() {
      return level;
    },
    expect(cost) {
      // Half of the cost does not depend on the dots, so taking them away does less than it seems
      const fits = Math.min(1, comfortable / Math.max(0.001, cost));
      level = Math.max(lowest, sharpest * fits);
      good = level;
    },
    move(cost, work = 0) {
      mean += (Math.min(cost, 0.1) - mean) * 0.06;
      const isLate = cost > slowFrame && work < cost * isThePage;
      // A very late frame counts as several, or the slowest machines would wait the longest
      slow = isLate ? slow + Math.min(5, cost / slowFrame) : Math.max(0, slow - 2);
      quick = cost < quickFrame ? quick + 1 : 0;
      if (watch) {
        watch.left -= 1;
        if (watch.left <= 0) decide(watch);
        slow = 0;
      } else if (level > good && slow > alreadyKnown) {
        level = good;
        slow = 0;
        proof = Math.min(proof * 2, enoughInMotion * 16);
      } else if (slow > patience) {
        if (level > lowest) watch = watchIt('as-it-is');
        slow = 0;
      } else if (quick > proof) {
        quick = 0;
        if (level > good) good = level;
        else level = Math.min(sharpest, level * 1.15);
      }
    },
    rest(cost) {
      if (cost > restingFrame) {
        late += 1;
        onTime = 0;
      } else {
        late = Math.max(0, late - 0.25);
        onTime += 1;
      }
      if (late > alreadyKnown) {
        most = Math.max(lowest, most * 0.8);
        level = Math.min(level, most);
        late = 0;
      } else if (onTime > enoughAtRest && level < most) {
        level = most;
        onTime = 0;
      }
    },
    giveUp() {
      level = lowest;
      good = lowest;
      most = lowest;
    },
  };
}
