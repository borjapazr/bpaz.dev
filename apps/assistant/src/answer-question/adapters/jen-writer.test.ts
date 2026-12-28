import type { AskRequest } from '@bpaz/contracts';
import { MastraLanguageModelV2Mock } from '@mastra/core/test-utils/llm-mock';
import { describe, expect, it } from 'vitest';

import { questions } from '../../../evals/questions.ts';
import { runJenEvals } from '../../../evals/run-jen-evals.ts';
import { createMastra } from '../../mastra/index.ts';
import type { Draft } from '../domain/draft.ts';
import { createJenWriter, messagesFor } from './jen-writer.ts';

type Turn = Awaited<ReturnType<MastraLanguageModelV2Mock['doGenerate']>>;

const turn = (content: Turn['content'], finishReason: Turn['finishReason'] = 'stop') => ({
  content,
  finishReason,
  usage: { inputTokens: 900, outputTokens: 60, totalTokens: 960 },
  warnings: [],
});
const says = (draft: Draft) => turn([{ type: 'text', text: JSON.stringify(draft) }]);
const searches = (query: string) =>
  turn(
    [
      {
        type: 'tool-call',
        toolCallId: 'one',
        toolName: 'searchContent',
        input: JSON.stringify({ query }),
      },
    ],
    'tool-calls',
  );

type Part =
  Awaited<ReturnType<MastraLanguageModelV2Mock['doStream']>>['stream'] extends ReadableStream<
    infer P
  >
    ? P
    : never;

/** The same turn, arriving in pieces. */
function* piecesOf({ content, finishReason, usage }: ReturnType<typeof turn>): Generator<Part> {
  yield { type: 'stream-start', warnings: [] };
  for (const part of content) {
    if (part.type === 'tool-call') yield part;
    if (part.type !== 'text') continue;
    yield { type: 'text-start', id: 'text' };
    for (const delta of part.text.match(/.{1,12}/gs) ?? []) {
      yield { type: 'text-delta', id: 'text', delta };
    }
    yield { type: 'text-end', id: 'text' };
  }
  yield { type: 'finish', finishReason, usage };
}

/** Everything is real except the model, which follows a script. */
function jenWith(...script: ReturnType<typeof turn>[]) {
  const model = new MastraLanguageModelV2Mock({
    doGenerate: script,
    doStream: script.map((step) => ({ stream: ReadableStream.from(piecesOf(step)) })),
  });
  // @ts-expect-error Mastra's own mock is not ready for `exactOptionalPropertyTypes`
  return { jen: createMastra(model).getAgent('jen'), model };
}

const vigo = { id: 'place:vigo', title: 'Vigo', text: 'Universidade de Vigo', href: '/x' };
const draft: Draft = {
  about: 'site',
  sourceIds: [vigo.id],
  action: null,
  also: [],
  show: null,
  text: 'Estudió en Vigo.',
  next: [],
};

const write = (jen: ReturnType<typeof jenWith>['jen'], request: AskRequest, sources = [vigo]) =>
  Array.fromAsync(createJenWriter(jen).write(request, { sources, here: null }));

describe('Jen, with a model that follows a script', () => {
  it('returns the draft and what it cost', async () => {
    const { jen } = jenWith(says(draft));
    const steps = await write(jen, { question: '¿Qué?', locale: 'es' });
    expect(steps.at(-1)).toEqual({
      type: 'written',
      draft,
      usage: { inputTokens: 900, outputTokens: 60 },
    });
  });

  it('tells what is written so far, and what it stands on comes first', async () => {
    const { jen } = jenWith(says(draft));
    const steps = await write(jen, { question: '¿Qué?', locale: 'es' });
    const texts = steps.flatMap((step) => (step.type === 'writing' ? [step.draft] : []));
    expect(texts.length).toBeGreaterThan(1);
    expect(texts.every(({ text, sourceIds }) => !text || sourceIds?.length === 1)).toBe(true);
  });

  it('looks for more in the language of the visitor, and tells what it finds', async () => {
    const { jen } = jenWith(
      searches('tapas'),
      says({ ...draft, text: 'No furancho.', sourceIds: ['place:furancho'] }),
    );
    const steps = await write(jen, { question: 'Onde ceo?', locale: 'gl' }, []);
    expect(steps).toContainEqual({ type: 'looking-for', words: 'tapas' });
    const found = steps.flatMap((step) => (step.type === 'found' ? step.sources : []));
    expect(found).toContainEqual(
      expect.objectContaining({ id: 'place:furancho', href: '/gl/world/furancho' }),
    );
    expect(steps.at(-1)).toMatchObject({ usage: { inputTokens: 1800 } });
  });

  it('is told in which language to answer, whatever the language of the site', () => {
    const ask = { question: 'Where does he work?', locale: 'gl' } as const;
    const last = messagesFor(ask, { sources: [vigo], here: null }).at(-1);
    expect(JSON.parse(last?.content ?? '')).toMatchObject({ answerIn: 'English' });
  });

  it('is measured by the evals: a source that is not the right one does not count', async () => {
    const asked = questions.filter(({ question }) => /^¿Qué estudió\?|Kubernetes/.test(question));
    const { jen } = jenWith(...asked.map(() => says({ ...draft, text: 'Vigo.' })));
    const { scores, verdict } = await runJenEvals(jen, asked);
    expect(scores['right-answer']).toBe(0.5);
    expect(verdict).toBe('scored');
  });
});
