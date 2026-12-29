/** Below this the world looks blurred. */
export const lowestSharpness = 0.75;

const lateFrame = 0.12;
/** With no graphics card at all a drawing takes this, and more. */
const hopelessFrame = 1;
/** So many on time, one after another, and the bad moment is over. Nobody asks them to be quick. */
const isOver = 24;
const slowFrame = 0.024;
const quickFrame = 0.0175;
const shortStall = 0.1;
/** A drawing that takes this leaves time for everything else in a frame. */
const comfortable = 0.015;
const tooDear = 0.5;
const longestStep = 2;
/** Turns closer than this, in seconds, are too many for a phone: some screens ask for a hundred and twenty. */
const enough = 0.01;
/** And this is enough when nobody moves: the sea, the birds and the cars look the same at thirty. */
const enoughToRest = 0.026;

export interface Situation {
  /** Pieces are still arriving. */
  readonly loading: boolean;
  /** Something on the screen is different from the last drawing: camera, pieces, theme or size. */
  readonly changed: boolean;
  /** Nobody moves the map, and nothing big happens in it. */
  readonly quiet?: boolean;
}

export interface Pace {
  readonly sharpness: number;
  /** Too slow to show a movement step by step: it is better to arrive. It may be only a bad moment. */
  readonly overwhelmed: boolean;
  /** There is no card here, or as if there were none. Only then what lives on the map stays still. */
  readonly hopeless: boolean;
  /**
   * What a drawing costs, in seconds, measured before anybody is looking. A weak card starts with fewer dots,
   * instead of finding out in the middle of the entrance.
   */
  expect(cost: number): void;
  /** How much what moves has to move on, after so many seconds. */
  step(elapsed: number): number;
  /** Called on every turn with the seconds since the last one. Says if it is worth drawing. */
  shouldDraw(elapsed: number, situation: Situation): boolean;
}

/**
 * What gives way when a machine struggles is first the sharpness and then how often it draws.
 * Never what is on the map, and never the answer to a click.
 *
 * One that is held in a hand, `inHand`, also rests when it can: it gets hot, and its battery ends.
 */
export function createPace(sharpest: number, inHand = false): Pace {
  let sharpness = sharpest;
  let drew = false;
  let rested = false;
  let sinceDrawn = 0;
  let lastCost = 0;
  let slow = 0;
  let quick = 0;
  let late = 0;
  let onTime = 0;
  let overwhelmed = false;
  let before = 0;

  /** The time after drawing is what the drawing cost. */
  function learn(cost: number, loading: boolean): void {
    lastCost = cost;
    // The bill of a drawing may come one or two turns later, so one on time proves nothing
    onTime = cost > lateFrame ? 0 : onTime + 1;
    if (onTime === 0) late += cost > hopelessFrame ? 3 : 1;
    else if (onTime > 2) late = 0;
    quick = cost < quickFrame ? quick + 1 : 0;
    if (late >= 5) {
      overwhelmed = true;
      sharpness = Math.min(sharpest, lowestSharpness);
    } else if (onTime > isOver) overwhelmed = false;
    // While pieces arrive there are stalls that say nothing about the machine
    if (loading) return;
    // A very late frame counts as several, or the slowest machines would wait the longest
    slow = cost > slowFrame ? slow + Math.min(5, cost / slowFrame) : Math.max(0, slow - 2);
    if (slow > 30) {
      sharpness = Math.min(sharpest, Math.max(lowestSharpness, sharpness * 0.8));
      slow = 0;
    } else if (quick > 600) {
      sharpness = Math.min(sharpest, sharpness * 1.15);
      quick = 0;
    }
  }

  return {
    get sharpness() {
      return sharpness;
    },
    get overwhelmed() {
      return overwhelmed;
    },
    get hopeless() {
      return overwhelmed && lastCost > hopelessFrame;
    },
    expect(cost) {
      // Half of the cost does not depend on the dots, so taking them away does less than it seems
      const fits = Math.min(1, comfortable / Math.max(0.001, cost));
      sharpness = Math.max(Math.min(sharpest, lowestSharpness), sharpest * fits);
      // This one is not going to show a scene step by step, with any number of dots
      overwhelmed ||= cost > tooDear;
      lastCost = cost;
    },
    step(elapsed) {
      // One stall is a pause, and things go on from where they were. Two in a row are a slow machine,
      // and time does not wait for it: a turn of one second would take five
      const most = overwhelmed ? longestStep : Math.max(shortStall, before * 1.5);
      before = elapsed;
      // The first frame may say that it was due before the loop began
      return Math.max(0, Math.min(elapsed, most, longestStep));
    },
    shouldDraw(elapsed, { loading, changed, quiet = false }) {
      sinceDrawn += elapsed;
      // Between two drawings with time to spare, being on time says nothing about the machine
      if (drew && (!rested || elapsed > lateFrame)) learn(elapsed, loading);
      rested = inHand && quiet;
      if (inHand && !overwhelmed && sinceDrawn < (quiet ? enoughToRest : enough)) {
        drew = false;
        return false;
      }
      // While pieces arrive, most of the time is for them. Then, the page has as much time as the
      // drawing takes, or it would not answer to anybody; and what changes together is drawn once
      const isHopeless = lastCost > hopelessFrame;
      const breath = lastCost > lateFrame ? lastCost * (isHopeless ? 2 : 1.4) : 0;
      const rest = loading ? Math.max(0.5, 6 * lastCost) : breath;
      // With no card only what has changed is drawn. Anybody else is having a bad moment, and what moves on the map
      // goes on moving: if it stopped, nobody would ever know that the moment is over
      drew = !overwhelmed || ((loading || changed || !isHopeless) && sinceDrawn > rest);
      if (drew) sinceDrawn = 0;
      return drew;
    },
  };
}
