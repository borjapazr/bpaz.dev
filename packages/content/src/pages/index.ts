import type { Locale } from '@bpaz/contracts';

import { connectPages } from '../../generated/pages.ts';
import { texts } from '../../generated/texts.ts';
import type { WrittenPage } from './written-page.ts';

export { connectPages } from '../../generated/pages.ts';
export type { WrittenPage } from './written-page.ts';

/** The whole page. As with an article, its text comes when somebody opens it. */
export async function readConnectPage(locale: Locale): Promise<WrittenPage> {
  const loaded = await texts[`connect.${locale}`]?.();
  if (!loaded) throw new Error(`Nobody has written how to connect in ${locale}`);
  return { ...connectPages[locale], ...loaded.text };
}
