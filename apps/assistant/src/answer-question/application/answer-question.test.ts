import type { AskRequest } from '@bpaz/contracts';
import { describe, expect, it, vi } from 'vitest';

import type { Draft } from '../domain/draft.ts';
import { createAnswerQuestion, gather, wholeAnswer } from './answer-question.ts';
import type { Allowance, Library, Writer, WriterStep } from './ports.ts';

const request: AskRequest = { question: 'Vigo', locale: 'es' };
const source = (id: string) => ({ id, title: id, text: 'Universidade de Vigo', href: `/${id}` });
const vigo = source('place:vigo');
const furancho = source('place:furancho');
const plexus = source('stage:Plexus');
const usage = { inputTokens: 900, outputTokens: 60 };
const draft: Draft = {
  sourceIds: [vigo.id],
  action: null,
  show: null,
  text: 'Estudió en Vigo.',
  next: [],
};

const library: Library = {
  find: (question) => (question.includes('Vigo') ? [vigo] : []),
  career: () => [plexus],
  at: (address) => (address === '/furancho' ? furancho : null),
};

/** A writer that tells what it is given, step by step. */
const writes = (...steps: WriterStep[]): Writer => ({
  async *write() {
    yield* steps;
  },
});

function setUp(writer: Writer | null, allowed = true) {
  const allowance = { canAsk: () => allowed, record: vi.fn<Allowance['record']>() };
  const onFailure = vi.fn<(error: unknown) => void>();
  const answerQuestion = createAnswerQuestion({ library, allowance, writer, onFailure });
  return { answerQuestion, allowance, onFailure };
}

describe('answering a question', () => {
  it('uses the model and writes down what it cost', async () => {
    const { answerQuestion, allowance } = setUp(writes({ type: 'written', draft, usage }));
    await expect(wholeAnswer(answerQuestion(request, 'v'))).resolves.toMatchObject({
      source: 'model',
      text: draft.text,
    });
    expect(allowance.record).toHaveBeenCalledWith('v', usage);
  });

  it('says the words as they come, once it is known what they stand on', async () => {
    const { answerQuestion } = setUp(
      writes(
        { type: 'looking-for', words: 'tapas' },
        { type: 'writing', draft: { text: 'Too soon' } },
        { type: 'writing', draft: { sourceIds: [vigo.id], text: 'Estudió' } },
        { type: 'writing', draft: { sourceIds: [vigo.id], text: 'Estudió en' } },
        { type: 'written', draft, usage },
      ),
    );
    const steps = await Array.fromAsync(answerQuestion(request, 'v'));
    expect(steps.slice(0, -1)).toEqual([
      { type: 'looking-for', words: 'tapas' },
      { type: 'text', delta: 'Estudió' },
      { type: 'text', delta: ' en' },
    ]);
    expect(steps.at(-1)).toMatchObject({ type: 'answer', answer: { text: draft.text } });
  });

  it('accepts a source that the writer found by itself', async () => {
    const { answerQuestion } = setUp(
      writes(
        { type: 'found', sources: [furancho] },
        { type: 'written', draft: { ...draft, sourceIds: [furancho.id] }, usage },
      ),
    );
    await expect(wholeAnswer(answerQuestion(request, 'v'))).resolves.toMatchObject({
      citations: [{ id: furancho.id }],
    });
  });

  it('says that it has nothing when what the model says cannot be trusted', async () => {
    const lie = { ...draft, sourceIds: [], text: 'Sí, en 1999.' };
    const { answerQuestion } = setUp(writes({ type: 'written', draft: lie, usage }));
    const answer = await wholeAnswer(answerQuestion(request, 'v'));
    expect(answer).toMatchObject({ source: 'model', citations: [] });
    expect(answer.text).not.toContain('1999');
  });

  it('answers with the search when there is no key', async () => {
    const { answerQuestion } = setUp(null);
    await expect(wholeAnswer(answerQuestion(request, 'v'))).resolves.toMatchObject({
      source: 'search',
    });
  });

  it('answers with the search when the budget is spent, without calling the model', async () => {
    const write = vi.fn<Writer['write']>();
    const { answerQuestion } = setUp({ write }, false);
    await expect(wholeAnswer(answerQuestion(request, 'v'))).resolves.toMatchObject({
      source: 'search',
    });
    expect(write).not.toHaveBeenCalled();
  });

  it('answers with the search when the model fails, and tells who watches', async () => {
    const { answerQuestion, onFailure } = setUp({
      // eslint-disable-next-line require-yield
      async *write() {
        throw new Error('down');
      },
    });
    await expect(wholeAnswer(answerQuestion(request, 'v'))).resolves.toMatchObject({
      source: 'search',
    });
    expect(onFailure).toHaveBeenCalledOnce();
  });
});

describe('what she takes with her before thinking', () => {
  it('always takes his path, and nothing twice', () => {
    const { sources } = gather({ ...request, question: 'Vigo' }, library);
    expect(sources).toEqual([vigo, plexus]);
  });

  it('looks for what was being talked about when the question alone says little (AST-13)', () => {
    const history = [{ question: '¿Qué hizo en Vigo?', answer: 'Estudió.' }];
    const { sources } = gather({ question: '¿Y después?', locale: 'es', history }, library);
    expect(sources).toContain(vigo);
  });

  it('knows what the visitor is looking at', () => {
    expect(gather({ ...request, path: '/furancho' }, library).here).toBe(furancho);
    expect(gather(request, library).here).toBeNull();
  });
});
