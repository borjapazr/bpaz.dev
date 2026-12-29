import type { Locale } from '@bpaz/contracts';

export type CircledPage = 'home' | 'about' | 'making' | 'privacy';

/**
 * What has a circle round it, made by hand, on the pages whose texts are not Markdown. In an article it is said where it
 * is: `:circle[…]`. A number or two words, and never two in the same part. The texts stay clean: they are also read by
 * Jen, by the search and by whoever asks for the page in Markdown.
 */
export const circled: Readonly<Record<Locale, Readonly<Record<CircledPage, readonly string[]>>>> = {
  es: {
    home: ['curiosidad', 'lo dice'],
    about: ['Casi diez años', '53 de 66'],
    making: ['ni un triángulo', '188 comentarios'],
    privacy: ['no personas', 'se borran'],
  },
  gl: {
    home: ['curiosidade', 'dío'],
    about: ['Case dez anos', '53 de 66'],
    making: ['nin un triángulo', '188 comentarios'],
    privacy: ['non persoas', 'bórranse'],
  },
  en: {
    home: ['curiosity', 'she says so'],
    about: ['Almost ten years', '53 out of 66'],
    making: ['not a single triangle', '188 numbered comments'],
    privacy: ['not people', 'they are deleted'],
  },
};
