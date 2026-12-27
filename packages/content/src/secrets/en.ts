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
};
