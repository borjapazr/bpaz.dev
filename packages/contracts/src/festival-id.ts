import { z } from 'zod';

/** What the year brings to the map, in the order in which it comes. */
export const festivalIds = [
  'carnival',
  'san-juan',
  'grape-harvest',
  'samain',
  'magosto',
  'christmas',
] as const;

export const festivalIdSchema = z.enum(festivalIds);
export type FestivalId = z.infer<typeof festivalIdSchema>;
