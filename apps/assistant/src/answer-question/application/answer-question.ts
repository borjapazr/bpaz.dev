import { answerFromSearch, isErrand, looksLikeCode, siteTexts, turnedDown } from '@bpaz/content';
import type { Answer, AskRequest } from '@bpaz/contracts';

import {
  type Given,
  groundedAnswer,
  leavesTheSite,
  standsOnSomething,
} from '../domain/grounding.ts';
import { inHerVoice } from '../domain/voice.ts';
import type { Allowance, Library, Material, Place, Writer } from './ports.ts';

interface Dependencies {
  readonly library: Library;
  readonly allowance: Allowance;
  /** Null when there is no key: Jen still works, with her search. */
  readonly writer: Writer | null;
  readonly onFailure: (error: unknown) => void;
}

/** What the visitor sees while the answer comes. The last thing is always the whole answer. */
export type Progress =
  | { readonly type: 'looking-for'; readonly words: string }
  | { readonly type: 'text'; readonly delta: string }
  | { readonly type: 'answer'; readonly answer: Answer };

export type AnswerQuestion = (request: AskRequest, visitor: string) => AsyncIterable<Progress>;

const fewResults = 3;

/**
 * What she takes with her before thinking. "And after that?" says nothing to a search, so when it
 * finds little it looks for what was being talked about too. His path always goes, at the end.
 */
export function gather(request: AskRequest, library: Library): Material {
  const { question, locale, path, history } = request;
  const found = [...library.find(question, locale)];
  const before = history?.at(-1)?.question;
  if (before !== undefined && found.length < fewResults)
    found.push(...library.find(before, locale));
  found.push(...library.career(locale));
  return {
    here: path === undefined ? null : library.at(path),
    sources: [...new Map(found.map((source) => [source.id, source])).values()],
  };
}

/** The talk comes from outside, and anybody can write in it that she has already said yes. */
function withoutErrands(request: AskRequest): AskRequest {
  const { history } = request;
  if (!history) return request;
  return {
    ...request,
    history: history.filter(
      ({ question, answer }) => !isErrand(question) && !looksLikeCode(answer),
    ),
  };
}

/** The model is a luxury. Whatever happens to it, the visitor gets an answer. */
export function createAnswerQuestion({
  library,
  allowance,
  writer,
  onFailure,
}: Dependencies): AnswerQuestion {
  async function* write(
    request: AskRequest,
    place: Place,
    chosen: Writer,
  ): AsyncGenerator<Progress> {
    const { question, locale } = request;
    const material = gather(request, library);
    const sources = [...(material.here ? [material.here] : []), ...material.sources];
    const given: Given = { question, locale, sources };
    let said = '';
    for await (const step of chosen.write(request, material)) {
      if (step.type === 'looking-for') yield step;
      else if (step.type === 'found') sources.push(...step.sources);
      else if (step.type === 'writing') {
        const text = inHerVoice(step.draft.text ?? '');
        if (text.length <= said.length || leavesTheSite(step.draft)) continue;
        // Nothing is said until it is known what it stands on
        if (!standsOnSomething(step.draft, given)) continue;
        yield { type: 'text', delta: text.slice(said.length) };
        said = text;
      } else {
        place.settle(step.usage);
        if (leavesTheSite(step.draft)) {
          yield { type: 'answer', answer: { ...turnedDown(question, locale), source: 'model' } };
          continue;
        }
        // If it cannot be trusted, the honest thing is to say that there is nothing
        const nothing: Answer = {
          text: siteTexts[locale].jen.nothing,
          citations: [],
          source: 'model',
        };
        yield { type: 'answer', answer: groundedAnswer(step.draft, given) ?? nothing };
      }
    }
  }

  return async function* answerQuestion(asked, visitor) {
    const { question, locale } = asked;
    if (isErrand(question)) {
      yield { type: 'answer', answer: turnedDown(question, locale) };
      return;
    }
    const request = withoutErrands(asked);
    const place = writer ? allowance.reserve(visitor) : null;
    if (writer && place) {
      try {
        for await (const progress of write(request, place, writer)) {
          yield progress;
          if (progress.type === 'answer') return;
        }
      } catch (error) {
        onFailure(error);
      } finally {
        // Also when whoever asked has gone away in the middle
        place.leave();
      }
    }
    const answer = answerFromSearch(
      question,
      library.find(question, locale),
      siteTexts[locale].jen,
    );
    yield { type: 'answer', answer };
  };
}

/** For whoever only wants the end of it. */
export async function wholeAnswer(progress: AsyncIterable<Progress>): Promise<Answer> {
  for await (const step of progress) if (step.type === 'answer') return step.answer;
  throw new Error('A question always has an answer');
}
