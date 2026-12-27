import type { SecretTexts } from './secret-text.ts';

export const secrets: SecretTexts['en'] = {
  letters: {
    name: 'The letters',
    riddle: 'The eight stones on the hill look solid. Push them.',
    says: [
      'It weighs twelve tons and falls with one finger. Like some systems in production.',
      'All of them down. Now you lift them. Just kidding: they stand up on their own.',
    ],
  },
  copita: {
    name: 'Copita',
    riddle: 'She is white, she runs a lot and she is never where you left her.',
    says: ['Look at her. This is Copita. She never stops.'],
  },
  bikes: {
    name: 'Four bikes',
    riddle: 'Somebody left four bikes lying next to the hillfort.',
    says: ['Four bikes and nobody around. Something is breathing in one of the baskets.'],
  },
  whale: {
    name: 'The whale',
    riddle: 'It breathes three times and says goodbye with its tail.',
    says: ['A whale. It fits neither in the ría nor in memory.'],
  },
  dolphins: {
    name: 'The dolphins',
    riddle: 'They go three by three and jump without warning.',
    says: ['Dolphins. They have always come to the ría, and never asked for an API.'],
  },
  octopus: {
    name: 'The octopus',
    riddle: 'If the sea boils in front of the lighthouse, it is not the water.',
    says: ['Eight arms and a single main thread. That is why it blocks.'],
  },
  nautilus: {
    name: 'The Nautilus',
    riddle: 'Verne sent it to the ría of Vigo for gold.',
    says: ['The Nautilus. Verne brought it to the ría of Vigo for the gold of Rande.'],
  },
  bottle: {
    name: 'Message in a bottle',
    riddle: 'Something small floats off the beach.',
    says: [
      'There is a note inside: “If you are reading this, the wifi of the island does not reach.”',
      'There is another note inside: “Three months waiting for a code review. Castaway.”',
      'There is another note inside: “404: island not found.”',
      'There is another note inside: “It works on my island.”',
    ],
  },
};
