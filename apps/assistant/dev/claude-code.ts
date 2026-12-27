import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { tmpdir } from 'node:os';
import { createInterface } from 'node:readline';
import { text } from 'node:stream/consumers';

import { z } from 'zod';

import type { JenModel } from '../src/mastra/agents/jen.ts';

/**
 * Claude Code, already signed in on this computer, dressed as a model for Mastra. It lets Jen be
 * tried with a real model when there is no key yet.
 *
 * Only here and only for whoever owns the subscription: a website that serves other people needs a
 * key of the API. That is why this is not in `src`, and the server that gets published does not
 * even contain it. See https://code.claude.com/docs/en/legal-and-compliance.
 */
type Model = Extract<
  JenModel,
  { readonly specificationVersion: 'v2'; readonly modelId: string; readonly supportedUrls: unknown }
>;
type Options = Parameters<Model['doStream']>[0];
type Part =
  Awaited<ReturnType<Model['doStream']>>['stream'] extends ReadableStream<infer P> ? P : never;
type FunctionTool = Extract<NonNullable<Options['tools']>[number], { type: 'function' }>;
type JsonSchema = Record<string, unknown>;

const lineSchema = z.union([
  z.object({
    type: z.literal('stream_event'),
    event: z.union([
      z.object({ type: z.literal('content_block_start') }),
      z.object({ delta: z.object({ partial_json: z.string() }) }),
    ]),
  }),
  z.object({
    type: z.literal('result'),
    is_error: z.boolean(),
    result: z.string().optional(),
    structured_output: z.unknown(),
    usage: z.object({
      input_tokens: z.number(),
      cache_creation_input_tokens: z.number().default(0),
      cache_read_input_tokens: z.number().default(0),
      output_tokens: z.number(),
    }),
  }),
]);
const toolCallSchema = z.object({
  callTool: z.object({ name: z.string(), input: z.record(z.string(), z.unknown()) }),
});

/** The conversation as one text: the command takes a question, not a list of messages. */
function transcriptOf(prompt: Options['prompt']): { system: string; talk: string } {
  const system: string[] = [];
  const talk: string[] = [];
  const now = prompt.findLastIndex(({ role }) => role === 'user');
  for (const [index, message] of prompt.entries()) {
    if (message.role === 'system') {
      system.push(message.content);
      continue;
    }
    // Who speaks and when has to be said, or the first question is taken for the one to answer
    const visitor = index === now ? '# Answer this' : '# Before, the visitor said';
    for (const part of message.content) {
      if (part.type === 'text') {
        talk.push(message.role === 'user' ? visitor : '# And you said', part.text);
      } else if (part.type === 'tool-call') {
        talk.push(`# You called ${part.toolName}`, JSON.stringify(part.input));
      } else if (part.type === 'tool-result') {
        talk.push(`# ${part.toolName} returned`, JSON.stringify(part.output));
      }
    }
  }
  return { system: system.join('\n\n'), talk: talk.join('\n\n') };
}

/** The command has no tools of ours, so calling one is one of the shapes an answer can have. */
function answerOrTool(answer: JsonSchema, tools: readonly FunctionTool[]): JsonSchema {
  const { properties = {}, required = [] } = z
    .object({ properties: z.record(z.string(), z.unknown()), required: z.array(z.string()) })
    .partial()
    .parse(answer);
  const calls = tools.map(({ name, inputSchema }) => ({
    type: 'object',
    properties: { name: { const: name }, input: inputSchema },
    required: ['name', 'input'],
  }));
  return {
    ...answer,
    // First, so that it is known soon whether an answer is coming
    properties: { callTool: { anyOf: [{ type: 'null' }, ...calls] }, ...properties },
    required: ['callTool', ...required],
  };
}

const howToCall = (tools: readonly FunctionTool[]) => `
## Tools
To use one, fill callTool and leave the rest empty: you will get what it returns and then answer.
To answer, callTool is null.
${tools.map(({ name, description }) => `- ${name}: ${description ?? ''}`).join('\n')}`;

const plainAnswer: JsonSchema = {
  type: 'object',
  properties: { text: { type: 'string' } },
  required: ['text'],
  additionalProperties: false,
};

export function createClaudeCodeModel(modelId = 'haiku'): Model {
  async function* run(options: Options): AsyncGenerator<Part> {
    const { system, talk } = transcriptOf(options.prompt);
    const tools = (options.tools ?? []).filter((tool) => tool.type === 'function');
    const format = options.responseFormat;
    const wanted = format?.type === 'json' ? format.schema : undefined;
    const hasShape = wanted !== undefined;
    const shape: JsonSchema = { ...(wanted ?? plainAnswer) };
    const claude = spawn(
      'claude',
      [
        '-p',
        `--model=${modelId}`,
        '--effort=low',
        '--output-format=stream-json',
        '--verbose',
        '--include-partial-messages',
        `--json-schema=${JSON.stringify(tools.length > 0 ? answerOrTool(shape, tools) : shape)}`,
        `--system-prompt=${tools.length > 0 ? system + howToCall(tools) : system}`,
        // Nothing of this computer goes in: no tools, no settings, no servers, no history
        '--tools=',
        '--setting-sources=',
        '--strict-mcp-config',
        '--no-session-persistence',
      ],
      { cwd: tmpdir(), signal: options.abortSignal, stdio: ['pipe', 'pipe', 'pipe'] },
    );
    const problems = text(claude.stderr);
    const closed = once(claude, 'close');
    claude.stdin.end(talk);

    yield { type: 'stream-start', warnings: [] };
    const id = randomUUID();
    let written = '';
    let sent = 0;
    let isOver = false;
    let final: unknown;
    let usage = { inputTokens: 0, outputTokens: 0, totalTokens: 0 };
    for await (const line of createInterface({ input: claude.stdout })) {
      const message = lineSchema.safeParse(JSON.parse(line)).data;
      if (message?.type === 'stream_event') {
        if (!('delta' in message.event)) {
          // It tries again when the shape is wrong. What has been said cannot be taken back
          isOver = sent > 0;
          written = '';
        }
        if (isOver || !('delta' in message.event)) continue;
        written += message.event.delta.partial_json;
        const isAnswer = hasShape && (tools.length === 0 || /"callTool"\s*:\s*null/.test(written));
        if (!isAnswer) continue;
        if (sent === 0) yield { type: 'text-start', id };
        yield { type: 'text-delta', id, delta: written.slice(sent) };
        sent = written.length;
      } else if (message) {
        if (message.is_error) throw new Error(message.result ?? 'Claude Code gave an error');
        final = message.structured_output;
        const { input_tokens, cache_creation_input_tokens, cache_read_input_tokens } =
          message.usage;
        const inputTokens = input_tokens + cache_creation_input_tokens + cache_read_input_tokens;
        const outputTokens = message.usage.output_tokens;
        usage = { inputTokens, outputTokens, totalTokens: inputTokens + outputTokens };
      }
    }
    await closed;
    if (final === undefined) throw new Error((await problems) || 'Claude Code said nothing');

    const call = toolCallSchema.safeParse(final).data?.callTool;
    if (call && sent === 0) {
      const { name: toolName, input } = call;
      yield { type: 'tool-call', toolCallId: id, toolName, input: JSON.stringify(input) };
    } else {
      if (sent === 0) {
        yield { type: 'text-start', id };
        const { text: said } = z.object({ text: z.string() }).parse(final);
        yield { type: 'text-delta', id, delta: hasShape ? JSON.stringify(final) : said };
      }
      yield { type: 'text-end', id };
    }
    yield { type: 'finish', finishReason: call ? 'tool-calls' : 'stop', usage };
  }

  return {
    specificationVersion: 'v2',
    provider: 'claude-code',
    modelId,
    supportedUrls: {},
    async doStream(options) {
      return { stream: ReadableStream.from(run(options)) };
    },
    async doGenerate(options) {
      const parts = await Array.fromAsync(run(options));
      const end = parts.find((part) => part.type === 'finish');
      const said = parts.flatMap((part) => (part.type === 'text-delta' ? [part.delta] : []));
      return {
        content: [
          ...(said.length > 0 ? [{ type: 'text' as const, text: said.join('') }] : []),
          ...parts.filter((part) => part.type === 'tool-call'),
        ],
        finishReason: end?.finishReason ?? 'error',
        usage: end?.usage ?? { inputTokens: 0, outputTokens: 0, totalTokens: 0 },
        warnings: [],
      };
    },
  };
}
