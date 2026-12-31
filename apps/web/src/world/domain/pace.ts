import { createSharpness } from './sharpness.ts';

const lateFrame = 0.12;
/** With no graphics card at all a drawing takes this, and more. */
const hopelessFrame = 1;
/** One like that may be a card that is learning. So many, with none on time between them, are how the machine is. */
const surely = 2;
/** Drawings that it has to answer. The bill of one comes with the next, or with the one after that. */
const questions = 4;
/** So many on time, one after another, and the bad moment is over. Nobody asks them to be quick. */
const isOver = 24;
const shortStall = 0.1;
const tooDear = 0.5;
const longestStep = 2;
/** Turns closer than this, in seconds, are too many for a phone: some screens ask for a hundred and twenty. */
const enough = 0.01;
/** And this is enough when nobody moves: the sea, the birds and the cars look the same at thirty. */
const enoughToRest = 0.026;
/** After so many seconds with nobody touching it, twenty times are enough: whoever is reading does not look at the birds. */
const isForgotten = 20;
const enoughIfForgotten = 0.043;

export interface Situation {
  /** Pieces are still arriving. */
  readonly loading: boolean;
  /** Something on the screen is different from the last drawing: camera, pieces, theme or size. */
  readonly changed: boolean;
  /** Nobody moves the map, and nothing big happens in it. */
  readonly quiet?: boolean;
  /** The card has not finished what it was asked for. See `scene/backlog.ts`. */
  readonly isBehind?: boolean;
}

export interface Pace {
  readonly sharpness: number;
  /** Too slow to show a movement step by step: it is better to arrive. It may be only a bad moment. */
  readonly overwhelmed: boolean;
  /** There is no card here, or as if there were none. Only then what lives on the map stays still. */
  readonly hopeless: boolean;
  /**
   * Everything is here. If until now it seemed hopeless it is asked once more, with nothing else to do: what is decided
   * from here is for the whole visit.
   */
  askAgain(): void;
  /** It has been asked, and it has not answered yet. */
  readonly isInDoubt: boolean;
  /**
   * What a drawing costs, in seconds, measured before anybody is looking. A weak card starts with fewer dots,
   * instead of finding out in the middle of the entrance.
   */
  expect(cost: number): void;
  /** How much what moves has to move on, after so many seconds. */
  step(elapsed: number): number;
  /** Called on every turn with the seconds since the last one. Says if it is worth drawing. */
  shouldDraw(elapsed: number, situation: Situation): boolean;
  /** What the page itself has worked in the drawing that it has just asked for, in seconds. The rest was the card. */
  worked(seconds: number): void;
}

/**
 * What gives way when a machine struggles is first the sharpness and then how often it draws.
 * Never what is on the map, and never the answer to a click.
 *
 * One that is held in a hand, `inHand`, also rests when it can: it gets hot, and its battery ends.
 */
export function createPace(sharpest: number, inHand = false): Pace {
  const sharpness = createSharpness(sharpest);
  let drew = false;
  let rested = false;
  let sinceDrawn = 0;
  /** What has gone by since the last drawing was asked for, until it is known what it has cost. */
  let owed = 0;
  let quietFor = 0;
  let work = 0;
  let lastCost = 0;
  let late = 0;
  let veryLate = 0;
  let onTime = 0;
  /** Drawings that are left to know what kind of machine this is. */
  let asking = 0;
  let overwhelmed = false;
  let before = 0;

  /** The time after drawing is what the drawing cost. */
  function learn(cost: number, loading: boolean): void {
    lastCost = cost;
    // The bill of a drawing may come one or two turns later, so one on time proves nothing
    onTime = cost > lateFrame ? 0 : onTime + 1;
    if (onTime === 0) {
      late += cost > hopelessFrame ? 3 : 1;
      if (cost > hopelessFrame) veryLate += 1;
    } else if (onTime > 2) {
      late = 0;
      veryLate = 0;
    }
    asking = veryLate >= surely ? 0 : Math.max(0, asking - 1);
    if (late >= 5) overwhelmed = true;
    else if (onTime > isOver) overwhelmed = false;
    if (overwhelmed && cost > hopelessFrame) sharpness.giveUp();
    // While pieces arrive there are stalls that say nothing about the machine
    else if (!loading) sharpness.move(cost, work);
  }

  return {
    get sharpness() {
      return sharpness.now;
    },
    get overwhelmed() {
      return overwhelmed;
    },
    get hopeless() {
      return overwhelmed && veryLate >= surely;
    },
    get isInDoubt() {
      return asking > 0;
    },
    askAgain() {
      if (!overwhelmed || (veryLate < surely && lastCost <= hopelessFrame)) return;
      asking = questions;
      onTime = 0;
      veryLate = 0;
    },
    expect(cost) {
      sharpness.expect(cost);
      // This one is not going to show a scene step by step, with any number of dots
      overwhelmed ||= cost > tooDear;
      lastCost = cost;
      veryLate = cost > hopelessFrame ? 1 : 0;
    },
    step(elapsed) {
      // One stall is a pause, and things go on from where they were. Two in a row are a slow machine,
      // and time does not wait for it: a turn of one second would take five
      const most = overwhelmed ? longestStep : Math.max(shortStall, before * 1.5);
      before = elapsed;
      // The first frame may say that it was due before the loop began
      return Math.max(0, Math.min(elapsed, most, longestStep));
    },
    shouldDraw(elapsed, { loading, changed, quiet = false, isBehind = false }) {
      sinceDrawn += elapsed;
      owed += elapsed;
      quietFor = quiet ? quietFor + elapsed : 0;
      // One more would only wait behind the others, and all of them would be paid for at once
      if (isBehind) return false;
      // Between two drawings with time to spare, being on time only says that it can be sharper
      if (drew && rested) sharpness.rest(owed);
      if (drew && (!rested || owed > lateFrame)) learn(owed, loading);
      owed = 0;
      rested = inHand && quiet && asking === 0;
      const resting = quietFor > isForgotten ? enoughIfForgotten : enoughToRest;
      if (inHand && !overwhelmed && sinceDrawn < (quiet ? resting : enough)) {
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
      drew =
        !overwhelmed || asking > 0 || ((loading || changed || !isHopeless) && sinceDrawn > rest);
      if (drew) sinceDrawn = 0;
      return drew;
    },
    worked(seconds) {
      work = seconds;
    },
  };
}
