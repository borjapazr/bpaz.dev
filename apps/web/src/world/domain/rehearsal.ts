/** One for the shadows, which are the dearest, and one as it is going to be, to know what it costs. */
const needed = 2;
/** If the last one was slow it may have been learning still. Before thinking badly of a card, it is asked again. */
const secondChances = 2;
/** Seconds. */
const isDoubtful = 0.12;
/** Not even a small one with no shadows should take this. */
const hopeless = 0.4;

/**
 * What happens before somebody sees the map. Building it while it arrives makes a phone stumble, and then nobody sees
 * it. So first everything is gathered, with nothing moving, then it is drawn for nobody, and then it is shown.
 */
export interface Rehearsal {
  /** Nobody sees the map yet. */
  readonly isOn: boolean;
  /** Pieces are still arriving, and it has not been drawn whole. */
  readonly isGathering: boolean;
  /** What has just arrived has been drawn small, and this is what it has cost. True when it is better not to wait. */
  looked(cost: number): boolean;
  /** It has been drawn whole. True when it was the last time. */
  played(cost: number): boolean;
  /** It is the first time that it is drawn whole. */
  readonly isFirst: boolean;
  /** The map opens with what there is. */
  leave(): void;
}

/** `isWanted`: on a computer, who comes to see a place can start looking round before. */
export function createRehearsal(isWanted: boolean): Rehearsal {
  let isOn = isWanted;
  let times = 0;
  let slow = 0;
  return {
    get isOn() {
      return isOn;
    },
    get isGathering() {
      return isOn && times === 0;
    },
    get isFirst() {
      return times === 0;
    },
    looked(cost) {
      slow = cost > hopeless ? slow + 1 : 0;
      return slow > 1;
    },
    played(cost) {
      times += 1;
      const isEnough = times >= needed && (cost <= isDoubtful || times >= needed + secondChances);
      if (isEnough) isOn = false;
      return isEnough;
    },
    leave() {
      isOn = false;
    },
  };
}
