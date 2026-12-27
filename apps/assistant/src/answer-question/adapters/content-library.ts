import { libraryFor, search } from '@bpaz/content';

import type { Library } from '../application/ports.ts';

const sourcesPerQuestion = 5;

export const contentLibrary: Library = {
  find: (question, locale) =>
    search(question, libraryFor(locale, { drafts: false }), sourcesPerQuestion),
};
