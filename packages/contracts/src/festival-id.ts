import { z } from 'zod';

/** What the year brings to the map, in the order in which it comes. The corn is no festival, but nearly. */
export const festivalIds = [
  'carnival',
  'san-juan',
  'corn',
  'grape-harvest',
  'samain',
  'magosto',
  'christmas',
] as const;

export const festivalIdSchema = z.enum(festivalIds);
export type FestivalId = z.infer<typeof festivalIdSchema>;
