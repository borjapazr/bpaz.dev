import type { Localised, SecretId } from '@bpaz/contracts';

export interface SecretText {
  readonly name: string;
  /** What the notebook says until somebody finds it. */
  readonly riddle: string;
  /** What Jen says when it is found. Some have more than one thing to say. */
  readonly says: readonly [string, ...string[]];
}
export type SecretTexts = Localised<Readonly<Record<SecretId, SecretText>>>;
