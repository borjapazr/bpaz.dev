import type { VisitTexts } from './visit-text.ts';

export const visit: VisitTexts['en'] = {
  name: 'Guided tour',
  invitation:
    'Is this your first time here? Let me show you around: seventeen stops, some four minutes, and you can get off at any of them.',
  start: 'Start the tour',
  alone: 'I would rather wander',
  again: (stops) => `Guided tour, in ${stops} stops`,
  chapters: {
    land: 'Where I am from',
    path: 'My path',
    words: 'What I write',
    wander: 'To get lost',
  },
  where: (chapter, number, total) => `${chapter}, ${number} of ${total}`,
  goTo: (chapter) => `Go to “${chapter}”`,
  stops: {
    frades:
      'We start at home. This is where I am from: the one in the square is me, and the one running around is Copita. Sometimes my brother Mauro is on the meadow, and then there is a match. Reusing components was invented in the countryside: look for the bathtub the cows drink from.',
    farm: 'The farm of my father, Lucho. By day he looks after the cows, and as soon as he can he is welding: these days, a magpie made of iron. I learnt from him that almost everything can be mended, and that what does not exist can be made.',
    hairdressers:
      "The hairdresser's of my mother, María Jesús, behind the house. This is where I learnt to listen before answering, which is half the job of an architect.",
    house:
      'And the house, with its palm tree. My godfather, José, is usually on the stone bench, doing sums in his notebook. They always come out right, and he has always been there.',
    horreo:
      'A hórreo keeps the harvest safe from mice. This one keeps my open source projects, and that is why it blinks. The one most people have taken home is a template to start an API.',
    ordes:
      'This is where I live now. The town hall square, the Alameda with its pruned plane trees, and murals on the walls. Walking around Ordes is scrolling with your feet.',
    workshop:
      'Agents come out of this workshop. The cable on the roof crosses half the map underground and ends at the lighthouse: when you ask Jen something, you see the data go by.',
    vigo: 'The path starts here. I studied telecommunications on this campus, from 2011 to 2016, and on the same hill I started working, at Gradiant. The dinosaur downtown is a mistake that the city decided to keep.',
    santiago:
      'From 2016 to 2026, Plexus, the white building with green letters. I came in as a developer and left as an architect. The cathedral is not mine, but leaving it out looked bad.',
    inditex:
      'And since May 2026, Inditex: Software Architect and AI Builder. The campus is all here, building by building, as seen from the air.',
    lighthouse:
      'The sea is the blog. Each buoy is an article, and the further it floats, the older it is. Jen lives in the lighthouse: a magpie who has read everything I have written. Ask her in the bar below. One for sorrow, says the rhyme, and two for joy.',
    harbour:
      'If you want to tell me something, moor here. LinkedIn, GitHub and X are on the card. The boat brings fish and packages, all of them with their version.',
    hillfort:
      'Two thousand years in production and not a line of documentation. I know a bit about old stones: with two historians I put the Roman inscriptions of Ourense on the internet.',
    furancho:
      'The evening falls, and that is the hour of the furancho: a house that sells its spare wine, with five tapas at most. The menu of this one is what I know how to do.',
    antenna:
      'It makes more sense at night. In 2016 an astrophysicist made up an alien message and dared the world to decode it. I was number 53 of the 66 who did.',
    fiesta:
      'There is no Galicia without a street party. The band is called Latencia Cero and its whole stage fits in a lorry. If you cannot hear them, the loudspeaker is next to the moon.',
    coruna:
      'And day breaks at the foot of the Tower of Hercules, the oldest Roman lighthouse still in use. Almost two thousand years without going down. Now that is high availability.',
  },
  more: 'Read the whole card',
  leave: 'Leave the tour',
  resume: 'Back to the tour',
  finish: 'Finish',
  end: {
    title: 'Now it is all yours',
    text: 'There are places left to see and things that are on no card: the map changes with the hour, the weather and the day of the year, and it hides more secrets than you will find today.',
    explore: 'Explore the map',
  },
};
