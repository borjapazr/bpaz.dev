import { answerFromSearch, siteTexts } from '@bpaz/content';
import type { Answer, AskRequest } from '@bpaz/contracts';

import { groundedAnswer } from '../domain/grounding.ts';
import type { Allowance, LanguageModel, Library } from './ports.ts';

interface Dependencies {
  readonly library: Library;
  readonly allowance: Allowance;
  /** Null when there is no key: Jen still works, with her search. */
  readonly model: LanguageModel | null;
  readonly onFailure: (error: unknown) => void;
}

export type AnswerQuestion = (request: AskRequest, visitor: string) => Promise<Answer>;

/** The model is a luxury. Whatever happens to it, the visitor gets an answer. */
export function createAnswerQuestion({
  library,
  allowance,
  model,
  onFailure,
}: Dependencies): AnswerQuestion {
  return async (request, visitor) => {
    const sources = library.find(request.question, request.locale);
    const plain = answerFromSearch(request.question, sources, siteTexts[request.locale].jen);
    if (!model || !allowance.canAsk(visitor)) return plain;
    try {
      const { draft, usage } = await model.write(request, sources);
      allowance.record(visitor, usage);
      return groundedAnswer(draft, sources) ?? plain;
    } catch (error) {
      onFailure(error);
      return plain;
    }
  };
}
