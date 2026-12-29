import { z } from 'zod';

import type { LongText } from '../articles/article.ts';

export const pageFrontMatterSchema = z.strictObject({
  title: z.string().min(3).max(60),
  summary: z.string().min(20).max(180),
});

/** A page of the site that is written in Markdown, in `packages/content/pages`. */
export interface WrittenPage extends KnownPage, LongText {}

/** What is known of it without opening it: its name, and what it says for whoever looks for something. */
export interface KnownPage extends z.infer<typeof pageFrontMatterSchema> {
  /** What each part says, with no marks and no code. */
  readonly sections: readonly { readonly title: string; readonly text: string }[];
}
