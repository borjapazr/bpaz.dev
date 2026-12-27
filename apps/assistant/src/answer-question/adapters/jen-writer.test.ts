import { MastraLanguageModelV2Mock } from '@mastra/core/test-utils/llm-mock';
import { describe, expect, it } from 'vitest';

import { questions } from '../../../evals/questions.ts';
import { runJenEvals } from '../../../evals/run-jen-evals.ts';
import { createMastra } from '../../mastra/index.ts';
import type { Draft } from '../domain/draft.ts';
import { createJenWriter } from './jen-writer.ts';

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

/** Everything is real except the model, which follows a script. */
function jenWith(...script: ReturnType<typeof turn>[]) {
  const model = new MastraLanguageModelV2Mock({ doGenerate: script });
  // @ts-expect-error Mastra's own mock is not ready for `exactOptionalPropertyTypes`
  return { jen: createMastra(model).getAgent('jen'), model };
}

const vigo = { id: 'place:vigo', title: 'Vigo', text: 'Universidade de Vigo', href: '/x' };

describe('Jen, with a model that follows a script', () => {
  it('returns the draft and what it cost', async () => {
    const draft: Draft = { text: 'Estudió en Vigo.', sourceIds: [vigo.id] };
    const { jen } = jenWith(says(draft));
    const written = await createJenWriter(jen).write({ question: '¿Qué?', locale: 'es' }, [vigo]);
    expect(written).toEqual({
      draft,
      found: [],
      usage: { inputTokens: 900, outputTokens: 60 },
    });
  });

  it('looks for more in the language of the visitor, and says what it found', async () => {
    const { jen, model } = jenWith(
      searches('tapas'),
      says({ text: 'No furancho.', sourceIds: ['place:furancho'] }),
    );
    const { found, usage } = await createJenWriter(jen).write(
      { question: 'Onde ceo?', locale: 'gl' },
      [],
    );
    expect(found).toContainEqual(
      expect.objectContaining({ id: 'place:furancho', href: '/gl/mundo/furancho' }),
    );
    expect(usage.inputTokens).toBe(1800);
    expect(model.doGenerateCalls).toHaveLength(2);
  });

  it('is measured by the evals: a source that is not the right one does not count', async () => {
    const asked = questions.filter(({ question }) => /estudió|Kubernetes/.test(question));
    const { jen } = jenWith(...asked.map(() => says({ text: 'Vigo.', sourceIds: [vigo.id] })));
    const { scores, verdict } = await runJenEvals(jen, asked);
    expect(scores['right-answer']).toBe(0.5);
    expect(verdict).toBe('scored');
  });
});
