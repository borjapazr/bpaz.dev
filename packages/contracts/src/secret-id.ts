import { z } from 'zod';

/** What the map hides. Nobody announces it: each one is found by pressing things, or by chance. */
export const secretIds = [
  'letters',
  'copita',
  'mauro',
  'bikes',
  'two-magpies',
  'stone',
  'tractor',
  'torc',
  'granary',
  'dinoseto',
  'crane',
  'speedboat',
  'galleon',
  'whale',
  'dolphins',
  'octopus',
  'nautilus',
  'bottle',
  'swords',
  'saucer',
  'moon',
  'lights',
  'trasno',
  'konami',
] as const;

export const secretIdSchema = z.enum(secretIds);
export type SecretId = z.infer<typeof secretIdSchema>;
