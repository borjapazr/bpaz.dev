import { privacyTexts } from '@bpaz/content';
import type { Locale } from '@bpaz/contracts';

/** What a link to this page says. The rest of its text comes with the page. */
export function knownPrivacy(locale: Locale) {
  const { title, lead } = privacyTexts[locale];
  return { title, lead };
}
