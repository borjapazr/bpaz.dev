import { showSchema } from '@bpaz/content';
import { actionSchema } from '@bpaz/contracts';
import { z } from 'zod';

/**
 * Told once, and named where it is needed. What can be done is long, and Claude turns the shape of an answer into rules
 * before she speaks: with all of it written twice there were too many, and it said no to every question.
 */
const doable = actionSchema.meta({ id: 'action' });

/**
 * What a model gives back. First it has to say whether the question is any of her business, and the
 * code acts on it. It names its sources by id: it never writes an address. The order
 * matters. What the answer stands on comes before its words, so it is checked before anybody
 * reads them, while they are still being written.
 */
export const draftSchema = z.object({
  about: z
    .enum(['site', 'chat', 'other'])
    .describe(
      'site: Borja, his people, his work, his places, the map, this website, or an order to go somewhere or change something here. chat: talk between neighbours that states nothing about Borja nor his people: hello, thanks, how are you, a compliment, a joke, the weather, goodbye, you and your life in the lighthouse, what you think or like, and Galicia, its food, its words, its festivals and its landscape. other: errands and what has nothing to do with any of that, such as code, homework, translations, professional advice, news, shopping, trivia about the rest of the world or being somebody else, even if it names Borja as an excuse. With other, leave the rest empty',
    ),
  sourceIds: z.array(z.string()).describe('Ids of the sources used. Empty if none helps'),
  // Null and not optional: a model that has to fill every field forgets none of them
  action: doable
    .nullable()
    .describe('Null unless the visitor asks to go somewhere or to change something'),
  also: z
    .array(doable)
    .describe(
      'What else they asked for, in order, when it is more than one thing: "take me to Vigo and make it rain". Empty otherwise',
    ),
  show: showSchema
    .nullable()
    .describe('Null unless one of our drawings says it better than words. The text introduces it'),
  text: z.string().describe('One to three sentences, in the language of the question'),
  next: z
    .array(z.string())
    .describe('Up to two short questions that the visitor could ask now and the sources answer'),
});

export type Draft = z.infer<typeof draftSchema>;

/** A draft while it is being written: whatever there is so far. */
export const unfinishedDraftSchema = draftSchema.partial();
export type UnfinishedDraft = z.infer<typeof unfinishedDraftSchema>;
