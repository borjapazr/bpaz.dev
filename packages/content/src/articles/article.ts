import { emblems, localeSchema } from '@bpaz/contracts';
import { z } from 'zod';

export const topics = ['ai', 'architecture', 'systems', 'web'] as const;
export type Topic = (typeof topics)[number];

/** What an author writes at the top of an article. Anything wrong here stops the build. */
export const frontMatterSchema = z.strictObject({
  title: z.string().min(3).max(90),
  summary: z.string().min(20).max(180),
  published: z.iso.date(),
  topic: z.enum(topics),
  emblem: z.enum(emblems),
  draft: z.boolean().default(false),
});

export const headingSchema = z.object({ id: z.string(), text: z.string() });
export type Heading = z.infer<typeof headingSchema>;

export const articleSchema = frontMatterSchema.extend({
  slug: z.string().regex(/^[\da-z]+(?:-[\da-z]+)*$/),
  locale: localeSchema,
  minutes: z.number().int().positive(),
  headings: z.array(headingSchema),
  html: z.string(),
});
/** One of its languages, as it comes out of its file. */
export type WrittenArticle = z.infer<typeof articleSchema>;
/** What is long, and travels only when somebody is going to read it. */
export type LongText = Pick<WrittenArticle, 'html' | 'headings'>;
export type WrittenSummary = Omit<WrittenArticle, keyof LongText>;

export interface ArticleSummary extends WrittenSummary {
  /** Its turn among all of them, from 1, that is the newest. Its buoy is that one: the nearest to the lighthouse is the first. */
  readonly place: number;
}
export type Article = ArticleSummary & LongText;
