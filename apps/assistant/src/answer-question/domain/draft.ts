import { actionSchema } from '@bpaz/contracts';
import { z } from 'zod';

/** What a model gives back. It names its sources by id: it never writes an address. */
export const draftSchema = z.object({
  text: z.string().max(600).describe('One or two sentences, in the language of the question'),
  sourceIds: z.array(z.string()).describe('Ids of the sources used. Empty if none helps'),
  action: actionSchema
    .optional()
    .describe('Only if the visitor asks to go somewhere or change something'),
});

export type Draft = z.infer<typeof draftSchema>;
