import { z } from 'zod';

import { actionSchema } from './action.ts';
import { localeSchema } from './locale.ts';

/** What the website sends to the assistant. Short on purpose: long texts are an attack or a mistake. */
export const maximumQuestionLength = 400;

export const askRequestSchema = z.object({
  question: z.string().trim().min(2).max(maximumQuestionLength),
  locale: localeSchema,
  /** Where the visitor is, so that "this" and "here" mean something. */
  path: z.string().max(200).optional(),
});
export type AskRequest = z.infer<typeof askRequestSchema>;

/** Where a fact comes from. An answer about Borja without one is not an answer. */
export const citationSchema = z.object({
  id: z.string(),
  title: z.string(),
  href: z.string(),
  /** How the source begins. Only when no model has read it for the visitor. */
  excerpt: z.string().optional(),
});
export type Citation = z.infer<typeof citationSchema>;

export const answerSchema = z.object({
  text: z.string(),
  citations: z.array(citationSchema),
  action: actionSchema.optional(),
  /** `search` means that no model took part: it is off, failed, or its budget is spent. */
  source: z.enum(['model', 'search']),
});
export type Answer = z.infer<typeof answerSchema>;
