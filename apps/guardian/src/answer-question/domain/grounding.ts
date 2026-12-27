import type { Findable } from '@bpaz/content';
import type { Action, Answer } from '@bpaz/contracts';

/** What a model gives back. It names its sources by id: it never writes an address. */
export interface Draft {
  readonly text: string;
  readonly sourceIds: readonly string[];
  readonly action?: Action | undefined;
}

/**
 * Turns a draft into an answer only if it stands on something. A model can be wrong or be
 * tricked, so what it says about its sources is checked here, with no model involved.
 */
export function groundedAnswer(draft: Draft, given: readonly Findable[]): Answer | null {
  const citations = given
    .filter((source) => draft.sourceIds.includes(source.id))
    .map(({ id, title, href }) => ({ id, title, href }));
  if (citations.length === 0 && !draft.action) return null;
  if (draft.action && !isKnown(draft.action, given)) return null;
  return {
    text: draft.text,
    citations,
    source: 'model',
    ...(draft.action ? { action: draft.action } : {}),
  };
}

function isKnown(action: Action, given: readonly Findable[]): boolean {
  return action.type !== 'open-article' || given.some(({ id }) => id === `article:${action.slug}`);
}
