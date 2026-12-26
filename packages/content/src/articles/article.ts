import { localeSchema } from '@bpaz/contracts';
import { z } from 'zod';

export const topics = ['ai', 'architecture', 'systems', 'web'] as const;
export const emblems = ['lamp', 'graph', 'windows', 'hexagon', 'rack', 'cursor'] as const;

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
  /** Text without marks. Search and Jen read this one. */
  text: z.string(),
});
export type Article = z.infer<typeof articleSchema>;
export type ArticleSummary = Omit<Article, 'html' | 'text' | 'headings'>;
