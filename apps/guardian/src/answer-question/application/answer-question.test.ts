import type { AskRequest } from '@bpaz/contracts';
import { describe, expect, it, vi } from 'vitest';

import { createAnswerQuestion } from './answer-question.ts';
import type { Allowance, LanguageModel } from './ports.ts';

const request: AskRequest = { question: 'Vigo', locale: 'es' };
const vigo = {
  id: 'place:vigo',
  title: 'Vigo',
  text: 'Universidade de Vigo',
  href: '/es/mundo/vigo',
};
const usage = { inputTokens: 900, outputTokens: 60 };

function setUp(model: LanguageModel | null, allowed = true) {
  const allowance = { canAsk: () => allowed, record: vi.fn<Allowance['record']>() };
  const onFailure = vi.fn<(error: unknown) => void>();
  const answerQuestion = createAnswerQuestion({
    library: { find: () => [vigo] },
    allowance,
    model,
    onFailure,
  });
  return { answerQuestion, allowance, onFailure };
}

const good: LanguageModel = {
  write: async () => ({ draft: { text: 'Estudió en Vigo.', sourceIds: [vigo.id] }, usage }),
};

describe('answering a question', () => {
  it('uses the model and writes down what it cost', async () => {
    const { answerQuestion, allowance } = setUp(good);
    await expect(answerQuestion(request, 'v')).resolves.toMatchObject({ source: 'model' });
    expect(allowance.record).toHaveBeenCalledWith('v', usage);
  });

  it('answers with the search when there is no key', async () => {
    const { answerQuestion } = setUp(null);
    await expect(answerQuestion(request, 'v')).resolves.toMatchObject({ source: 'search' });
  });

  it('answers with the search when the budget is spent, without calling the model', async () => {
    const write = vi.fn<LanguageModel['write']>();
    const { answerQuestion } = setUp({ write }, false);
    await expect(answerQuestion(request, 'v')).resolves.toMatchObject({ source: 'search' });
    expect(write).not.toHaveBeenCalled();
  });

  it('answers with the search when the model fails, and tells who watches', async () => {
    const { answerQuestion, onFailure } = setUp({ write: () => Promise.reject(new Error('down')) });
    await expect(answerQuestion(request, 'v')).resolves.toMatchObject({ source: 'search' });
    expect(onFailure).toHaveBeenCalledOnce();
  });
});
