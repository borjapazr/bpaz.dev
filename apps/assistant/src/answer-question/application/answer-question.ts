import { answerFromSearch, siteTexts } from '@bpaz/content';
import type { Answer, AskRequest } from '@bpaz/contracts';

import { groundedAnswer } from '../domain/grounding.ts';
import type { Allowance, Writer, Library } from './ports.ts';

interface Dependencies {
  readonly library: Library;
  readonly allowance: Allowance;
  /** Null when there is no key: Jen still works, with her search. */
  readonly writer: Writer | null;
  readonly onFailure: (error: unknown) => void;
}

export type AnswerQuestion = (request: AskRequest, visitor: string) => Promise<Answer>;

/** The model is a luxury. Whatever happens to it, the visitor gets an answer. */
export function createAnswerQuestion({
  library,
  allowance,
  writer,
  onFailure,
}: Dependencies): AnswerQuestion {
  return async (request, visitor) => {
    const sources = library.find(request.question, request.locale);
    const plain = answerFromSearch(request.question, sources, siteTexts[request.locale].jen);
    if (!writer || !allowance.canAsk(visitor)) return plain;
    try {
      const { draft, found, usage } = await writer.write(request, sources);
      allowance.record(visitor, usage);
      return groundedAnswer(draft, [...sources, ...found]) ?? plain;
    } catch (error) {
      onFailure(error);
      return plain;
    }
  };
}
