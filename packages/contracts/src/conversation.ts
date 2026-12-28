import { z } from 'zod';

import { actionSchema } from './action.ts';
import { localeSchema } from './locale.ts';
import { surfaceSchema } from './surface.ts';

/** What the website sends to the assistant. Short on purpose: long texts are an attack or a mistake. */
export const maximumQuestionLength = 400;
const longestAnswer = 1000;

/** How much of the talk goes with each question. Nothing of it is kept anywhere else. */
export const rememberedTurns = 4;

const turnSchema = z.object({
  question: z.string().max(maximumQuestionLength),
  answer: z.string().max(longestAnswer),
});
export type Turn = z.infer<typeof turnSchema>;

export const askRequestSchema = z.object({
  question: z.string().trim().min(2).max(maximumQuestionLength),
  locale: localeSchema,
  /** Where the visitor is, so that "this" and "here" mean something. */
  path: z.string().max(200).optional(),
  /** What was said before, so that "and in Vigo?" means something too. */
  history: z.array(turnSchema).max(rememberedTurns).optional(),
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
  /** What comes after it, in its order, when somebody asks for several things at once. */
  also: z.array(actionSchema).optional(),
  /** Something drawn with our own pieces, when it says it better than words. */
  surface: surfaceSchema.optional(),
  /** What could be asked next. */
  next: z.array(z.string()).optional(),
  /** `search` means that no model took part: it is off, failed, or its budget is spent. */
  source: z.enum(['model', 'search']),
});
export type Answer = z.infer<typeof answerSchema>;
