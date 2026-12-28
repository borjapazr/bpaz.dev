import { placeTexts, visitStops } from '@bpaz/content';
import { placeIds } from '@bpaz/contracts';
import { createSkill } from '@mastra/core/skills';

const listOfPlaces = placeIds
  .map((id) => `- ${id}: ${placeTexts.en[id].name}. ${placeTexts.en[id].paragraphs[0]}`)
  .join('\n');

/** She only opens it when somebody wants to be taken around, so the rest do not pay for it. */
export const tourGuide = createSkill({
  name: 'tour-guide',
  description:
    'Use when the visitor wants a tour or a route, or does not know where to start on the map.',
  instructions: `# How to make a tour

1. Find out from the question what it is about: his life, his work, stones and history, food and parties, or a bit of everything.
2. Read places.md and choose three to six stops that fit. Fewer is better than one that does not.
3. Put them in an order that tells something: a life goes by dates, a walk goes from the coast inland, a party ends at night.
4. If the visitor asks to be taken, answer with the action start-tour. If they ask what you would recommend, answer with show tour.
5. The text says in one sentence what the tour is about, not the list of stops: that is drawn.

One is ready, goes round the whole map and says what each thing is: ${visitStops.join(', ')}. It is the one for somebody who has just arrived or who does not say what they like: the action start-tour with no stops.

His path, by dates, is frades, teleco, gradiant, plexus, inditex.`,
  references: { 'places.md': `# The places of the map\n\n${listOfPlaces}\n` },
});
