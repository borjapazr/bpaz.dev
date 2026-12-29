import { languageOf } from '@bpaz/content';
import { type AskRequest, askRequestSchema, defaultLocale } from '@bpaz/contracts';
import { z } from 'zod';

import {
  type AnswerQuestion,
  wholeAnswer,
} from '../answer-question/application/answer-question.ts';
import { origin } from './identity.ts';

/**
 * Jen for other agents, through A2A: they send her a message and she answers it at once, or word by word if they
 * prefer to see her write. Nothing is kept, so there is never a task to come back to. She speaks version 1.0 and the
 * one before. See https://a2a-protocol.org/latest/specification.
 */
const messageSchema = z.object({
  contextId: z.string().optional(),
  taskId: z.string().optional(),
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

/** The reason is for the agent, and the words for whoever reads its log. */
const about = (reason: string) => [
  { '@type': 'type.googleapis.com/google.rpc.ErrorInfo', reason, domain: 'a2a-protocol.org' },
];
const problems = {
  notJson: { code: -32_700, message: 'Invalid JSON payload' },
  notCall: { code: -32_600, message: 'Request payload validation error' },
  noMethod: { code: -32_601, message: 'Method not found' },
  badMessage: { code: -32_602, message: 'Invalid parameters' },
  noTask: {
    code: -32_001,
    message: 'Task not found: every message is answered at once, and nothing is kept',
    data: about('TASK_NOT_FOUND'),
  },
  noNotices: {
    code: -32_003,
    message: 'Push notifications are not supported',
    data: about('PUSH_NOTIFICATION_NOT_SUPPORTED'),
  },
  noVersion: {
    code: -32_009,
    message: 'Version not supported: she speaks 1.0 and 0.3',
    data: about('VERSION_NOT_SUPPORTED'),
  },
} as const;

type Id = string | number | null;
const failed = (id: Id, error: (typeof problems)[keyof typeof problems]) => ({
  jsonrpc: '2.0' as const,
  id,
  error,
});

interface Request {
  readonly ask: AskRequest;
  readonly contextId: string;
}

function requestIn({ message }: z.infer<typeof sendSchema>): Request | null {
  const question = message.parts.map(({ text }) => text ?? '').join(' ');
  const locale = message.metadata?.locale ?? languageOf(question, defaultLocale);
  const ask = askRequestSchema.safeParse({ question, locale }).data;
  return ask ? { ask, contextId: message.contextId ?? crypto.randomUUID() } : null;
}

/** The same things, said as each version wants them. */
interface Dialect {
  message(text: string, sources: readonly object[], contextId: string): object;
  begins(taskId: string, contextId: string): object;
  writes(piece: Piece, taskId: string, contextId: string): object;
  ends(taskId: string, contextId: string): object;
}
/** Something more of the answer. If it does not go on from what was there, it takes its place. */
interface Piece {
  readonly text?: string;
  readonly sources?: readonly object[];
  readonly goesOn: boolean;
}

const artifactId = 'answer';
const now = () => new Date().toISOString();

const current: Dialect = {
  message: (text, sources, contextId) => ({
    message: {
      role: 'ROLE_AGENT',
      messageId: crypto.randomUUID(),
      contextId,
      parts: [{ text }, { data: { sources } }],
    },
  }),
  begins: (id, contextId) => ({
    task: { id, contextId, status: { state: 'TASK_STATE_WORKING', timestamp: now() } },
  }),
  writes: ({ text, sources, goesOn }, taskId, contextId) => ({
    artifactUpdate: {
      taskId,
      contextId,
      artifact: { artifactId, parts: [sources ? { data: { sources } } : { text }] },
      append: goesOn,
      lastChunk: sources !== undefined,
    },
  }),
  ends: (taskId, contextId) => ({
    statusUpdate: {
      taskId,
      contextId,
      status: { state: 'TASK_STATE_COMPLETED', timestamp: now() },
    },
  }),
};

const before: Dialect = {
  message: (text, sources, contextId) => ({
    kind: 'message',
    role: 'agent',
    messageId: crypto.randomUUID(),
    contextId,
    parts: [
      { kind: 'text', text },
      { kind: 'data', data: { sources } },
    ],
  }),
  begins: (id, contextId) => ({
    kind: 'task',
    id,
    contextId,
    status: { state: 'working', timestamp: now() },
  }),
  writes: ({ text, sources, goesOn }, taskId, contextId) => ({
    kind: 'artifact-update',
    taskId,
    contextId,
    artifact: {
      artifactId,
      parts: [sources ? { kind: 'data', data: { sources } } : { kind: 'text', text }],
    },
    append: goesOn,
    lastChunk: sources !== undefined,
  }),
  ends: (taskId, contextId) => ({
    kind: 'status-update',
    taskId,
    contextId,
    status: { state: 'completed', timestamp: now() },
    final: true,
  }),
};

const ways: Readonly<Record<string, { dialect: Dialect; isLive: boolean }>> = {
  SendMessage: { dialect: current, isLive: false },
  SendStreamingMessage: { dialect: current, isLive: true },
  'message/send': { dialect: before, isLive: false },
  'message/stream': { dialect: before, isLive: true },
};

const sourcesOf = (citations: readonly { title: string; href: string }[]) =>
  citations.map(({ title, href }) => ({ title, url: origin + href }));

async function* wordByWord(
  progress: ReturnType<AnswerQuestion>,
  dialect: Dialect,
  contextId: string,
): AsyncGenerator<object> {
  const taskId = crypto.randomUUID();
  yield dialect.begins(taskId, contextId);
  let said = '';
  for await (const step of progress) {
    if (step.type === 'looking-for') continue;
    if (step.type === 'text') {
      yield dialect.writes({ text: step.delta, goesOn: said !== '' }, taskId, contextId);
      said += step.delta;
      continue;
    }
    const { text, citations } = step.answer;
    const goesOn = said !== '' && text.startsWith(said);
    const rest = goesOn ? text.slice(said.length) : text;
    if (rest !== '') yield dialect.writes({ text: rest, goesOn }, taskId, contextId);
    yield dialect.writes({ sources: sourcesOf(citations), goesOn: true }, taskId, contextId);
  }
  yield dialect.ends(taskId, contextId);
}

/** The answer, or the way to see it being written. */
export async function answerAgent(
  body: string,
  answerQuestion: AnswerQuestion,
  { visitor, version }: { readonly visitor: string; readonly version: string | undefined },
): Promise<object | AsyncIterable<object>> {
  let json: unknown;
  try {
    json = JSON.parse(body);
  } catch {
    return failed(null, problems.notJson);
  }
  const call = callSchema.safeParse(json).data;
  if (!call) return failed(null, problems.notCall);
  const { id, method, params } = call;
  // What comes after the second number is the same version
  if (version && !/^(?:1\.0|0\.3)(?:\.\d+)?$/.test(version)) return failed(id, problems.noVersion);
  if (/^(?:GetTask|CancelTask|SubscribeToTask|tasks\/(?:get|cancel|resubscribe))$/.test(method)) {
    return failed(id, problems.noTask);
  }
  if (/PushNotificationConfig/i.test(method)) return failed(id, problems.noNotices);
  const way = ways[method];
  if (!way) return failed(id, problems.noMethod);
  const sent = sendSchema.safeParse(params).data;
  if (sent?.message.taskId) return failed(id, problems.noTask);
  const request = sent ? requestIn(sent) : null;
  if (!request) return failed(id, problems.badMessage);

  const { ask, contextId } = request;
  const { dialect, isLive } = way;
  const reply = (result: object) => ({ jsonrpc: '2.0' as const, id, result });
  if (isLive) {
    const steps = wordByWord(answerQuestion(ask, visitor), dialect, contextId);
    return (async function* replies() {
      for await (const step of steps) yield reply(step);
    })();
  }
  const { text, citations } = await wholeAnswer(answerQuestion(ask, visitor));
  return reply(dialect.message(text, sourcesOf(citations), contextId));
}
