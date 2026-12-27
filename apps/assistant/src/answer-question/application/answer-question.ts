import { answerFromSearch, siteTexts } from '@bpaz/content';
import type { Answer, AskRequest } from '@bpaz/contracts';

import { type Given, groundedAnswer, standsOnSomething } from '../domain/grounding.ts';
import type { Allowance, Library, Material, Writer } from './ports.ts';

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

/** The model is a luxury. Whatever happens to it, the visitor gets an answer. */
export function createAnswerQuestion({
  library,
  allowance,
  writer,
  onFailure,
}: Dependencies): AnswerQuestion {
  async function* write(
    request: AskRequest,
    visitor: string,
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
        const text = step.draft.text ?? '';
        // Nothing is said until it is known what it stands on
        if (text.length <= said.length || !standsOnSomething(step.draft, given)) continue;
        yield { type: 'text', delta: text.slice(said.length) };
        said = text;
      } else {
        allowance.record(visitor, step.usage);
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

  return async function* answerQuestion(request, visitor) {
    if (writer && allowance.canAsk(visitor)) {
      try {
        for await (const progress of write(request, visitor, writer)) {
          yield progress;
          if (progress.type === 'answer') return;
        }
      } catch (error) {
        onFailure(error);
      }
    }
    const answer = answerFromSearch(
      request.question,
      library.find(request.question, request.locale),
      siteTexts[request.locale].jen,
    );
    yield { type: 'answer', answer };
  };
}

/** For whoever only wants the end of it. */
export async function wholeAnswer(progress: AsyncIterable<Progress>): Promise<Answer> {
  for await (const step of progress) if (step.type === 'answer') return step.answer;
  throw new Error('A question always has an answer');
}
