import type { ParchmentTexts } from './parchment-text.ts';

export const parchment: ParchmentTexts['en'] = {
  title: 'What the map hides',
  lead: 'Secrets that nobody announces, with a clue for each one. If you give up, turn it over: it says where it is, when it comes out, and takes you there.',
  open: 'What the map hides',
  close: 'Roll up the parchment',
  turn: 'Where is it?',
  turnBack: 'Back to the clue',
  turnAll: 'Turn them all over',
  take: 'Take me there',
  doIt: 'Do it for me',
  found: 'Found',
  back: 'Back to the parchment',
  still:
    'Your device asks for less movement, so what only exists by moving will not come out. Everything else is here.',
  notesTitle: 'And what changes on its own',
  notes: {
    night: {
      title: 'At night',
      text: 'Lamps and windows light up, and the moon comes out in its phase. On an empty lot in Ordes, a nightclub that no longer exists builds itself.',
    },
    weather: {
      title: 'In bad weather',
      text: 'When it rains people open their umbrellas and hurry up. In the fog the lighthouse sounds its horn, and in a storm there is lightning, the sea gets rough and the turbines turn three times faster.',
    },
    year: {
      title: 'Through the year',
      text: 'The corn grows with the calendar, and on seven dates the map dresses up for the occasion. There is no need to wait:',
    },
    sound: {
      title: 'With your ears',
      text: 'The loudspeaker is next to the moon. Each place has its own sound: the fountain, the waves, the street party and, at LP45, the music through the walls.',
    },
    stamps: {
      title: 'The credential',
      text: 'Each place gives you its stamp. Three of them belong to no place, and all three come from the list above.',
    },
    outside: {
      title: 'Off the map',
      text: 'Jen takes orders: try “make it night” or “take me to Vigo”. And if you like terminals, type curl bpaz.dev.',
    },
  },
  seeNight: 'See LP45 at night',
  seeStorm: 'See a storm',
};
