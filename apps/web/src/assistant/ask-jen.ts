import { answerFromSearch, libraryFor, siteTexts } from '@bpaz/content';
import { type Answer, answerSchema, type AskRequest } from '@bpaz/contracts';

import { showDrafts } from '../shared/show-drafts.ts';

const patience = 20_000;

/** Asks the assistant. If it is off, slow or out of budget, Jen looks in her own notes. */
export async function askJen(request: AskRequest): Promise<Answer> {
  try {
    const response = await fetch('/api/ask', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(request),
      signal: AbortSignal.timeout(patience),
    });
    if (response.ok) return answerSchema.parse(await response.json());
  } catch {
    // Not an error for the visitor: the search below always answers
  }
  return answerFromSearch(
    request.question,
    libraryFor(request.locale, { drafts: showDrafts }),
    siteTexts[request.locale].jen,
  );
}
