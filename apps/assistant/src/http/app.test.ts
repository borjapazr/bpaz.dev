import type { Answer } from '@bpaz/contracts';
import { describe, expect, it, vi } from 'vitest';

import type { AnswerQuestion } from '../answer-question/application/answer-question.ts';
import { createApp } from './app.ts';

const answer: Answer = { text: 'Hola.', citations: [], source: 'search' };

function setUp() {
  const answerQuestion = vi.fn<AnswerQuestion>(async () => answer);
  const app = createApp({ answerQuestion, model: null });
  const ask = (body: string, headers = {}) =>
    app.request('/api/ask', { method: 'POST', body, headers });
  return { answerQuestion, app, ask };
}

describe('the doors of the assistant', () => {
  it('passes the question and who asks', async () => {
    const { answerQuestion, ask } = setUp();
    const question = { question: '¿Quién eres?', locale: 'es' };
    const response = await ask(JSON.stringify(question), { 'x-visitor-address': '203.0.113.7' });
    expect(await response.json()).toEqual(answer);
    expect(answerQuestion).toHaveBeenCalledWith(question, '203.0.113.7');
  });

  it.each(['', '{}', '{"question":"x","locale":"fr"}'])('refuses %j', async (body) => {
    const { answerQuestion, ask } = setUp();
    expect((await ask(body)).status).toBe(400);
    expect(answerQuestion).not.toHaveBeenCalled();
  });

  it('refuses a body that is too long', async () => {
    const { ask } = setUp();
    const response = await ask('x'.repeat(5000), { 'content-length': '5000' });
    expect(response.status).toBe(413);
  });

  it('keeps the doors of Mastra closed', async () => {
    const { app } = setUp();
    expect((await app.request('/api/agents')).status).toBe(404);
  });
});
