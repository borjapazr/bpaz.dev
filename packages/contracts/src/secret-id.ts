import { z } from 'zod';

/** What the map hides. Nobody announces it: each one is found by pressing things, or by chance. */
export const secretIds = [
  'letters',
  'copita',
  'bikes',
  'stone',
  'tractor',
  'whale',
  'dolphins',
  'octopus',
  'nautilus',
  'bottle',
  'saucer',
  'moon',
  'lights',
  'trasno',
  'konami',
] as const;

export const secretIdSchema = z.enum(secretIds);
export type SecretId = z.infer<typeof secretIdSchema>;
