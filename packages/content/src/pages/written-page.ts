import { z } from 'zod';

import type { Heading } from '../articles/article.ts';

export const pageFrontMatterSchema = z.strictObject({
  title: z.string().min(3).max(60),
  summary: z.string().min(20).max(180),
});

/** A page of the site that is written in Markdown, in `packages/content/pages`. */
export interface WrittenPage extends z.infer<typeof pageFrontMatterSchema> {
  readonly headings: readonly Heading[];
  readonly html: string;
  /** What each part says, with no marks and no code. */
  readonly sections: readonly { readonly title: string; readonly text: string }[];
}
