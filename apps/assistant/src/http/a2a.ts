import { type AskRequest, askRequestSchema, defaultLocale } from '@bpaz/contracts';
import { z } from 'zod';

import {
  type AnswerQuestion,
  wholeAnswer,
} from '../answer-question/application/answer-question.ts';
import { origin } from './identity.ts';

/**
 * Jen for other agents, through A2A: they send her a message and she answers it at once, so there
 * is never a task to follow. She speaks version 1.0 and the one before. See
 * https://a2a-protocol.org/latest/specification.
 */
const messageSchema = z.object({
  contextId: z.string().optional(),
  parts: z.array(z.object({ text: z.string().optional() })).min(1),
  metadata: z.object({ locale: z.string().optional() }).optional(),
});
const callSchema = z.object({
  jsonrpc: z.literal('2.0'),
  id: z.union([z.string(), z.number(), z.null()]),
  method: z.string(),
  params: z.unknown(),
});
const sendSchema = z.object({ message: messageSchema });

const problems = {
  notJson: { code: -32_700, message: 'Invalid JSON payload' },
  notCall: { code: -32_600, message: 'Request payload validation error' },
  noMethod: { code: -32_601, message: 'Method not found' },
  badMessage: { code: -32_602, message: 'Invalid parameters' },
  noTask: { code: -32_001, message: 'Task not found: every message is answered at once' },
} as const;

type Id = string | number | null;
const failed = (id: Id, error: (typeof problems)[keyof typeof problems]) => ({
  jsonrpc: '2.0' as const,
  id,
  error,
});

function requestIn(params: unknown): { ask: AskRequest; contextId: string } | null {
  const sent = sendSchema.safeParse(params).data?.message;
  const ask = askRequestSchema.safeParse({
    question: sent?.parts.map(({ text }) => text ?? '').join(' '),
    locale: sent?.metadata?.locale ?? defaultLocale,
  }).data;
  return ask ? { ask, contextId: sent?.contextId ?? crypto.randomUUID() } : null;
}

export async function answerAgent(
  body: string,
  answerQuestion: AnswerQuestion,
  visitor: string,
): Promise<object> {
  let json: unknown;
  try {
    json = JSON.parse(body);
  } catch {
    return failed(null, problems.notJson);
  }
  const call = callSchema.safeParse(json).data;
  if (!call) return failed(null, problems.notCall);
  const { id, method, params } = call;
  const isOld = method === 'message/send';
  if (/^(?:GetTask|CancelTask|tasks\/get|tasks\/cancel)$/.test(method)) {
    return failed(id, problems.noTask);
  }
  if (!isOld && method !== 'SendMessage') return failed(id, problems.noMethod);
  const request = requestIn(params);
  if (!request) return failed(id, problems.badMessage);

  const answer = await wholeAnswer(answerQuestion(request.ask, visitor));
  const sources = answer.citations.map(({ title, href }) => ({
    title,
    url: origin + href,
  }));
  const { contextId } = request;
  const messageId = crypto.randomUUID();
  return {
    jsonrpc: '2.0',
    id,
    result: isOld
      ? {
          kind: 'message',
          role: 'agent',
          messageId,
          contextId,
          parts: [
            { kind: 'text', text: answer.text },
            { kind: 'data', data: { sources } },
          ],
        }
      : {
          message: {
            role: 'ROLE_AGENT',
            messageId,
            contextId,
            parts: [{ text: answer.text }, { data: { sources } }],
          },
        },
  };
}
