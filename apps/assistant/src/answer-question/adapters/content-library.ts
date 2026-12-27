import { careerFor, entryAt, libraryFor, search } from '@bpaz/content';

import type { Library } from '../application/ports.ts';

const sourcesPerQuestion = 6;
const published = { drafts: false };

export const contentLibrary: Library = {
  find: (question, locale) => search(question, libraryFor(locale, published), sourcesPerQuestion),
  career: (locale) => careerFor(locale, published),
  at: (address) => entryAt(address, published),
};
