import { Script } from 'node:vm';

import type { Answer, AskRequest } from '@bpaz/contracts';
import { describe, expect, it, vi } from 'vitest';

import { contentLibrary } from '../answer-question/adapters/content-library.ts';
import type { AnswerQuestion, Progress } from '../answer-question/application/answer-question.ts';
import { createPace } from '../limit-usage/domain/pace.ts';
import { createApp } from './app.ts';
import { createMcpDoor } from './mcp/door.ts';

const answer: Answer = {
  text: 'Estudió en Vigo.',
  citations: [{ id: 'place:vigo', title: 'Vigo', href: '/es/world/vigo' }],
  source: 'model',
};

const pace = () => createPace({ perVisitor: 5, everybody: 100 }, () => 0);

function setUp(...before: Progress[]) {
  const asked = vi.fn<(request: AskRequest, visitor: string) => void>();
  const answerQuestion: AnswerQuestion = async function* answerQuestion(request, visitor) {
    asked(request, visitor);
    yield* before;
    yield { type: 'answer', answer };
  };
  const mcp = createMcpDoor({ library: contentLibrary, answerQuestion });
  const app = createApp({ answerQuestion, mcp, pace: pace(), model: null });
  const post = (path: string, body: unknown, headers = {}) =>
    app.request(path, {
      method: 'POST',
      body: typeof body === 'string' ? body : JSON.stringify(body),
      headers: {
        'content-type': 'application/json',
        accept: 'application/json, text/event-stream',
        ...headers,
      },
    });
  return { asked, app, post };
}

describe('how often one may call, whichever the door is (SEC-06)', () => {
  const doors = [
    ['/api/ask', { question: '¿Quién eres?', locale: 'es' }],
    ['/api/mcp', { jsonrpc: '2.0', id: 1, method: 'tools/list' }],
    ['/api/a2a', { jsonrpc: '2.0', id: 1, method: 'message/send', params: {} }],
    ['/api/agent', {}],
  ] as const;

  it.each(doors)('%s: says when to come back', async (path, body) => {
    const { app, post } = setUp();
    const from = (address: string) => post(path, body, { 'x-visitor-address': address });
    const calls = await Promise.all(Array.from({ length: 6 }, async () => from('203.0.113.7')));
    expect(calls.map(({ status }) => status === 429)).toEqual([...Array(5).fill(false), true]);
    expect(calls[5]?.headers.get('retry-after')).toBe('60');
    expect((await from('203.0.113.8')).status).not.toBe(429);
    // Whoever looks after the server can always ask if it is well
    expect((await app.request('/api/health')).status).toBe(200);
  });

  it('counts all the doors together', async () => {
    const { post } = setUp();
    const headers = { 'x-visitor-address': '2001:db8:1:2::1' };
    await Promise.all(doors.map(async ([path, body]) => post(path, body, headers)));
    await post('/api/ask', {}, headers);
    // Another address of the same house
    const last = await post('/api/ask', {}, { 'x-visitor-address': '2001:db8:1:2::ffff' });
    expect(last.status).toBe(429);
  });
});

describe('one question, one answer', () => {
  it('passes the question and who asks', async () => {
    const { asked, post } = setUp();
    const question = { question: '¿Quién eres?', locale: 'es' };
    const response = await post('/api/ask', question, { 'x-visitor-address': '203.0.113.7' });
    expect(await response.json()).toEqual(answer);
    expect(asked).toHaveBeenCalledWith(question, '203.0.113.7');
  });

  it.each(['', '{}', '{"question":"x","locale":"fr"}'])('refuses %j', async (body) => {
    const { asked, post } = setUp();
    expect((await post('/api/ask', body)).status).toBe(400);
    expect(asked).not.toHaveBeenCalled();
  });

  it('refuses a body that is too long', async () => {
    const { post } = setUp();
    const response = await post('/api/ask', 'x'.repeat(20_000), { 'content-length': '20000' });
    expect(response.status).toBe(413);
  });

  it('tells who arrives how to talk to it', async () => {
    const { app } = setUp();
    const response = await app.request('/.well-known/ai-catalog.json');
    expect(response.headers.get('content-type')).toBe('application/ai-catalog+json');
    expect(response.headers.get('access-control-allow-origin')).toBe('*');
  });

  it('keeps the doors of Mastra closed', async () => {
    const { app } = setUp();
    expect((await app.request('/api/agents')).status).toBe(404);
  });
});

describe('AG-UI: the answer while it is written (AGT-02)', () => {
  const run = {
    threadId: 't',
    runId: 'r',
    state: {},
    tools: [],
    forwardedProps: {},
    messages: [
      { id: '1', role: 'user', content: '¿Qué hizo en Vigo?' },
      { id: '2', role: 'assistant', content: 'Estudió.' },
      { id: '3', role: 'user', content: '¿Y después?' },
    ],
    context: [
      { description: 'locale', value: 'es' },
      { description: 'page', value: '/es/world/vigo' },
    ],
  };

  it('reads the talk, and tells every step in order', async () => {
    const { asked, post } = setUp(
      { type: 'looking-for', words: 'vigo' },
      { type: 'text', delta: 'Estudió' },
    );
    const response = await post('/api/agent', run);
    expect(response.headers.get('content-type')).toContain('text/event-stream');
    // Whoever is in the middle must not keep her words until the end
    expect(response.headers.get('cache-control')).toContain('no-transform');
    expect(response.headers.get('x-accel-buffering')).toBe('no');
    const events = (await response.text())
      .split('\n\n')
      .filter(Boolean)
      .map((line): { type: string; delta?: string; result?: unknown } =>
        JSON.parse(line.replace('data: ', '')),
      );
    expect(events.map(({ type }) => type)).toEqual([
      'RUN_STARTED',
      'TOOL_CALL_START',
      'TOOL_CALL_ARGS',
      'TOOL_CALL_END',
      'TEXT_MESSAGE_START',
      'TEXT_MESSAGE_CONTENT',
      'TEXT_MESSAGE_CONTENT',
      'TEXT_MESSAGE_END',
      'RUN_FINISHED',
    ]);
    expect(
      events.filter(({ type }) => type === 'TEXT_MESSAGE_CONTENT').map(({ delta }) => delta),
    ).toEqual(['Estudió', ' en Vigo.']);
    expect(events.at(-1)?.result).toEqual(answer);
    expect(asked).toHaveBeenCalledWith(
      {
        question: '¿Y después?',
        locale: 'es',
        path: '/es/world/vigo',
        history: [{ question: '¿Qué hizo en Vigo?', answer: 'Estudió.' }],
      },
      'local',
    );
  });

  it('starts another message when what was being said was wrong', async () => {
    const { post } = setUp({ type: 'text', delta: 'He won a Nobel' });
    const text = await (await post('/api/agent', run)).text();
    expect(text.match(/TEXT_MESSAGE_START/g)).toHaveLength(2);
  });

  it('refuses a run that does not end with a question', async () => {
    const { post } = setUp();
    const messages = run.messages.slice(0, 2);
    expect((await post('/api/agent', { ...run, messages })).status).toBe(400);
  });
});

describe('MCP: the site for the agents of others (AGT-03)', () => {
  const headers = { 'mcp-protocol-version': '2025-06-18' };
  const call = async (post: ReturnType<typeof setUp>['post'], method: string, params = {}) => {
    const response = await post('/api/mcp', { jsonrpc: '2.0', id: 1, method, params }, headers);
    const text = await response.text();
    const json: { result: Record<string, unknown> } = JSON.parse(
      text.startsWith('{') ? text : (/^data: (.*)$/m.exec(text)?.[1] ?? 'null'),
    );
    return json.result;
  };

  it('offers only things that read', async () => {
    const { post } = setUp();
    const { tools } = await call(post, 'tools/list');
    expect(tools).toMatchObject([
      { name: 'search', annotations: { readOnlyHint: true } },
      { name: 'read', annotations: { readOnlyHint: true } },
      { name: 'ask_jen', annotations: { readOnlyHint: true } },
      { name: 'show_place', annotations: { readOnlyHint: true } },
    ]);
  });

  it('searches, and gives whole addresses', async () => {
    const { post } = setUp();
    const result = await call(post, 'tools/call', {
      name: 'search',
      arguments: { query: 'furancho', language: 'es' },
    });
    expect(result['structuredContent']).toMatchObject({
      results: [{ title: 'El furancho', url: 'https://bpaz.dev/es/world/furancho' }],
    });
  });

  it('reads a page, and says when there is none', async () => {
    const { post } = setUp();
    const read = (url: string) => call(post, 'tools/call', { name: 'read', arguments: { url } });
    expect(await read('https://bpaz.dev/en/about')).toMatchObject({
      content: [{ text: expect.stringContaining('Plexus Tech') }],
    });
    expect(await read('/en/nope')).toMatchObject({ isError: true });
  });

  it('asks Jen with the same limits as the website', async () => {
    const { asked, post } = setUp();
    const result = await call(post, 'tools/call', {
      name: 'ask_jen',
      arguments: { question: 'What did he study?' },
    });
    expect(result['structuredContent']).toEqual({
      answer: answer.text,
      sources: [{ title: 'Vigo', url: 'https://bpaz.dev/es/world/vigo' }],
    });
    expect(asked).toHaveBeenCalledWith(expect.objectContaining({ locale: 'en' }), 'local');
  });
});

/** As the version of July 2026 wants it: each call says who it is and what it understands. */
async function modern(method: string, params: object = {}, name?: string) {
  const version = '2026-07-28';
  const response = await setUp().post(
    '/api/mcp',
    {
      jsonrpc: '2.0',
      id: 1,
      method,
      params: {
        ...params,
        _meta: {
          'io.modelcontextprotocol/protocolVersion': version,
          'io.modelcontextprotocol/clientInfo': { name: 'test', version: '1' },
          'io.modelcontextprotocol/clientCapabilities': {},
        },
      },
    },
    {
      'mcp-protocol-version': version,
      'mcp-method': method,
      ...(name ? { 'mcp-name': name } : {}),
    },
  );
  const { result }: { result: Record<string, unknown> } = JSON.parse(await response.text());
  return result;
}

const poll = async (cursor: string | null) =>
  modern(
    'events/poll',
    { name: 'article.published', arguments: { language: 'es' }, cursor },
    'article.published',
  );

describe('MCP: what is newest (AGT-09)', () => {
  it('shows a place, with words for whoever cannot see the card', async () => {
    const shown = await modern(
      'tools/call',
      { name: 'show_place', arguments: { place: 'vigo', language: 'gl' } },
      'show_place',
    );
    expect(shown).toMatchObject({
      content: [{ text: expect.stringContaining('https://bpaz.dev/gl/world/vigo') }],
      structuredContent: { place: 'vigo', name: 'Vigo', near: expect.any(Array) },
    });
  });

  it('gives a card that asks nobody for anything', async () => {
    const { tools } = await modern('tools/list');
    expect(tools).toContainEqual(
      expect.objectContaining({ _meta: { ui: { resourceUri: 'ui://bpaz/place.html' } } }),
    );
    const { contents } = await modern(
      'resources/read',
      { uri: 'ui://bpaz/place.html' },
      'ui://bpaz/place.html',
    );
    expect(contents).toMatchObject([{ mimeType: 'text/html;profile=mcp-app' }]);
    const page = String(Array.isArray(contents) ? contents[0].text : '');
    expect(page).not.toMatch(/(?:src|href)=|url\(|https?:\/\//);
    // It goes in the conversation of somebody else: it cannot weigh
    expect(page.length).toBeLessThan(24_000);
    const [, script = ''] = /<script>([\s\S]*)<\/script>/.exec(page) ?? [];
    // Nobody compiles it, so here it is seen at least that it can be read
    expect(() => new Script(script)).not.toThrow();
  });

  it('teaches how to talk about Borja', async () => {
    const { skills } = await modern('skills/list');
    expect(skills).toMatchObject([{ frontmatter: { name: 'borja-paz' } }]);
  });

  it('tells of a new article, once, and from then on only what comes later', async () => {
    const first = await poll(null);
    expect(first).toMatchObject({ events: [], hasMore: false });
    const all = await poll('2020-01-01/nothing');
    expect(all['events']).toContainEqual(
      expect.objectContaining({
        eventId: 'how-this-site-was-made',
        data: expect.objectContaining({
          url: 'https://bpaz.dev/es/writing/how-this-site-was-made',
        }),
      }),
    );
    expect(all['cursor']).toBe(first['cursor']);
    expect(await poll(String(all['cursor']))).toMatchObject({ events: [] });
  });

  it('says how an address can go on', async () => {
    const { completion } = await modern('completion/complete', {
      ref: { type: 'ref/resource', uri: 'bpaz://page{+path}' },
      argument: { name: 'path', value: '/es/world/sant' },
    });
    expect(completion).toMatchObject({ values: ['/es/world/santiago'] });
  });
});

const send = async (method: string, params: unknown) =>
  (await setUp().post('/api/a2a', { jsonrpc: '2.0', id: 7, method, params })).json();

describe('A2A: an agent talks to Jen (AGT-04)', () => {
  const message = { messageId: 'm', role: 'ROLE_USER', parts: [{ text: 'What did he study?' }] };

  it('answers in version 1.0', async () => {
    expect(await send('SendMessage', { message })).toMatchObject({
      jsonrpc: '2.0',
      id: 7,
      result: {
        message: {
          role: 'ROLE_AGENT',
          parts: [{ text: answer.text }, { data: { sources: [{}] } }],
        },
      },
    });
  });

  it('answers in the version before', async () => {
    expect(await send('message/send', { message })).toMatchObject({
      result: { kind: 'message', role: 'agent', parts: [{ kind: 'text', text: answer.text }, {}] },
    });
  });

  it.each([
    ['SendStreamingMessage', 'statusUpdate', 'TASK_STATE_COMPLETED'],
    ['message/stream', 'status-update', 'completed'],
  ])('is seen writing with %s (AGT-10)', async (method, last, state) => {
    const { post } = setUp(
      { type: 'looking-for', words: 'vigo' },
      { type: 'text', delta: 'Estudió' },
    );
    const response = await post('/api/a2a', { jsonrpc: '2.0', id: 7, method, params: { message } });
    expect(response.headers.get('content-type')).toContain('text/event-stream');
    const steps = (await response.text())
      .split('\n\n')
      .filter(Boolean)
      .map((line) => line.replace('data: ', ''));
    // It begins, two pieces of the answer, where it comes from and the end
    expect(steps).toHaveLength(5);
    expect(steps[1]).toContain('"text":"Estudió"');
    expect(steps[2]).toContain('"text":" en Vigo."');
    expect(steps[2]).toContain('"append":true');
    expect(steps[3]).toContain('https://bpaz.dev/es/world/vigo');
    expect(steps[4]).toContain(last);
    expect(steps[4]).toContain(`"state":"${state}"`);
  });

  it('takes back what was wrong, and says the good one in its place', async () => {
    const { post } = setUp({ type: 'text', delta: 'He won a Nobel' });
    const params = { message };
    const call = { jsonrpc: '2.0', id: 7, method: 'SendStreamingMessage', params };
    const text = await (await post('/api/a2a', call)).text();
    expect(text).toMatch(/"text":"Estudió en Vigo\."[^\n]*"append":false/);
  });

  it('answers in the language of the question', async () => {
    const { asked, post } = setUp();
    const params = { message };
    await post('/api/a2a', { jsonrpc: '2.0', id: 7, method: 'SendMessage', params });
    expect(asked).toHaveBeenCalledWith(expect.objectContaining({ locale: 'en' }), 'local');
  });

  it('does not pretend to speak a version that it does not know', async () => {
    const { post } = setUp();
    const call = { jsonrpc: '2.0', id: 7, method: 'SendMessage', params: { message } };
    const say = async (version: string) =>
      (await post('/api/a2a', call, { 'a2a-version': version })).json();
    expect(await say('1.0')).toHaveProperty('result');
    expect(await say('2.0')).toMatchObject({ error: { code: -32_009 } });
  });

  it.each([
    ['GetTask', { id: 'x' }, -32_001],
    ['SendMessage', { message: { ...message, taskId: 'x' } }, -32_001],
    ['CreateTaskPushNotificationConfig', {}, -32_003],
    ['Dance', {}, -32_601],
    ['SendMessage', { message: { parts: [] } }, -32_602],
  ])('says what is wrong with %s', async (method, params, code) => {
    expect(await send(method, params)).toMatchObject({ error: { code } });
  });
});
