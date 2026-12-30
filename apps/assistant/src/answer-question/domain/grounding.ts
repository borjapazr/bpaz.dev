import { drawingOf, type Findable, looksLikeCode } from '@bpaz/content';
import { type Action, type Answer, type Locale, surfaceWith } from '@bpaz/contracts';

import type { Draft, UnfinishedDraft } from './draft.ts';
import { inHerVoice } from './voice.ts';

/** What somebody asked, and what she was given to answer it. */
export interface Given {
  readonly question: string;
  readonly locale: Locale;
  readonly sources: readonly Findable[];
}

const longestText = 600;
const longestSuggestion = 90;
const mostSuggestions = 2;
/** Besides the first one. More than this is somebody playing with her. */
const mostActions = 2;

/**
 * Whether a draft leaves the site: the model says so itself, or has begun to write a program. Until
 * it has said what the question is about, it counts as leaving, so nothing of it is read.
 */
export function leavesTheSite({ about, text = '' }: UnfinishedDraft): boolean {
  return (about !== 'site' && about !== 'chat') || looksLikeCode(text);
}

/**
 * Whether a draft stands on something: a source that was really given, something to do, or a
 * drawing that is filled in here. A model can be wrong or be tricked, so it is checked with no
 * model involved. It needs no text, so it is known before the first word goes out.
 */
export function standsOnSomething(draft: UnfinishedDraft, { sources }: Given): boolean {
  if (!areKnown(draft, sources)) return false;
  const named = draft.sourceIds ?? [];
  return (
    sources.some(({ id }) => named.includes(id)) || Boolean(draft.action) || Boolean(draft.show)
  );
}

/** Turns a draft into an answer, or into nothing if it cannot be trusted. */
export function groundedAnswer(draft: Draft, given: Given): Answer | null {
  if (!areKnown(draft, given.sources)) return null;
  if (!standsOnSomething(draft, given) && !isSmallTalk(draft) && !isModest(draft.text, given))
    return null;
  // A tour that starts is seen on the map, so it is not drawn too
  const isLeaving = draft.action?.type === 'start-tour';
  const drawing =
    draft.show && !isLeaving ? drawingOf(draft.show, given.locale, { drafts: false }) : null;
  const also = draft.also.slice(0, mostActions);
  const next = draft.next
    .filter((question) => question.length <= longestSuggestion)
    .slice(0, mostSuggestions)
    .map(inHerVoice);
  return {
    text: inHerVoice(draft.text).slice(0, longestText),
    citations: given.sources
      .filter(({ id }) => draft.sourceIds.includes(id))
      .map(({ id, title, href }) => ({ id, title, href })),
    source: 'model',
    ...(draft.action ? { action: draft.action } : {}),
    ...(draft.action && also.length > 0 ? { also } : {}),
    ...(drawing ? { surface: surfaceWith(crypto.randomUUID(), drawing) } : {}),
    ...(next.length > 0 ? { next } : {}),
  };
}

const areKnown = ({ action, also = [] }: UnfinishedDraft, sources: readonly Findable[]) =>
  [...(action ? [action] : []), ...also].every((one) => isKnown(one, sources));

function isKnown(action: Action, sources: readonly Findable[]): boolean {
  return (
    action.type !== 'open-article' || sources.some(({ id }) => id === `article:${action.slug}`)
  );
}

const longestModest = 320;
const aboutHim = /\b(?:borja|mauro)\b/iu;

/**
 * Talk between neighbours says nothing about him, so there is nothing to check: she may say yes, count the
 * steps of her lighthouse or name a village. If he is in it, it is not small talk.
 */
function isSmallTalk({ about, text }: Draft): boolean {
  return about === 'chat' && text.length <= longestModest && !aboutHim.test(text);
}

const yes = /^(?:s[ií]|yes|yep|claro|por supuesto|desde luego|of course|sure)(?!\p{L})/iu;
const namesInside = /(?<=[\p{Ll},;:»”] )\p{Lu}\p{L}+/gu;
const familiar = new Set(
  'Borja Paz Jen Galicia Mr Mars Copita English Spanish Galician Castelán'.split(' '),
);

/**
 * With no source she may say that she does not know, or talk about herself. No figures, no yes, and
 * no name that is not in the question or in what she was given: those would be made up.
 */
function isModest(text: string, { question, sources }: Given): boolean {
  if (text.length > longestModest || /\d/.test(text) || yes.test(text)) return false;
  const mentioned = [question, ...sources.map(({ title, text: what }) => `${title} ${what}`)]
    .join(' ')
    .toLowerCase();
  return [...text.matchAll(namesInside)].every(
    ([name]) => familiar.has(name) || mentioned.includes(name.toLowerCase()),
  );
}
