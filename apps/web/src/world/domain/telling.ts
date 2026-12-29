import type { SecretId } from '@bpaz/contracts';

/** Seconds until a sentence can be said again. By then, whoever presses has come back to it. */
const rests = 180;

/**
 * These ones tell something with each press: what is written in a bottle, or each part of a scene that the camera
 * follows. Without its words it would be another thing.
 */
const tellers: ReadonlySet<SecretId> = new Set(['bottle', 'bikes', 'two-magpies', 'galleon']);

/**
 * Whether Jen has to say it. The first time is a find, and the eighth letter that somebody throws down in a row is a joke
 * that they have already heard seven times. What is pressed goes on answering: a stone falls the same.
 */
export function createTelling(now: () => number = Date.now) {
  const said = new Map<string, number>();
  return function isWorthSaying(secret: SecretId, saying: number): boolean {
    if (tellers.has(secret)) return true;
    const sentence = `${secret} ${saying}`;
    const last = said.get(sentence) ?? Number.NEGATIVE_INFINITY;
    if (now() - last < rests * 1000) return false;
    said.set(sentence, now());
    return true;
  };
}
