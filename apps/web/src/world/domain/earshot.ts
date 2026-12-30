/** Who only passes by does not stop to listen: what is brought has been heard for a while, in seconds. */
const stays = 0.9;
/** Each sound that is open takes eleven megabytes. When nobody has heard it for this long, it goes. */
const forgets = 12;

interface Heard {
  /** Since when, without a pause. */
  since: number;
  last: number;
  isHere: boolean;
}

/** Which sounds are worth having open: the ones that are heard, and the ones that have just been. */
export interface Earshot<Id> {
  look(id: Id, isHeard: boolean, now: number): 'nothing' | 'has-to-be-here' | 'can-go';
}

export function createEarshot<Id>(): Earshot<Id> {
  const known = new Map<Id, Heard>();
  return {
    look(id, isHeard, now) {
      const one = known.get(id);
      if (!one) {
        if (isHeard) known.set(id, { since: now, last: now, isHere: false });
        return 'nothing';
      }
      if (isHeard) {
        one.last = now;
        one.isHere ||= now - one.since >= stays;
        return one.isHere ? 'has-to-be-here' : 'nothing';
      }
      if (one.isHere && now - one.last < forgets) return 'has-to-be-here';
      known.delete(id);
      return one.isHere ? 'can-go' : 'nothing';
    },
  };
}
