import type { Localised } from '@bpaz/contracts';

interface Section {
  readonly title: string;
  /** One paragraph for each thing. */
  readonly text: readonly string[];
}

export const privacyIds = [
  'nothing',
  'visits',
  'device',
  'jen',
  'agents',
  'limits',
  'network',
  'links',
  'rights',
  'contact',
] as const;
export type PrivacyId = (typeof privacyIds)[number];

/**
 * What happens with the data of a visitor. Each sentence is true of the code: whoever changes what
 * is stored or sent changes this too. Jen reads it, and answers with it.
 */
export interface PrivacyText {
  readonly title: string;
  readonly lead: string;
  readonly sections: Readonly<Record<PrivacyId, Section>>;
}
export type PrivacyTexts = Localised<PrivacyText>;
