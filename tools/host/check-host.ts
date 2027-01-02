/**
 * Asks a site from outside for everything that it needs from whoever hosts it, and says what is wrong. It is for the day
 * after a deployment, and for the day that it moves to somewhere else: it names no provider.
 *
 * Usage: `pnpm check:host [https://bpaz.dev] [--at <address>] [--ask] [--knock]`
 *
 * - `--at`: the address of a server that the name does not lead to yet, to look at it before moving.
 * - `--ask`: also asks Jen something. It costs what a question costs.
 * - `--knock`: also calls seventy times in a row. For a minute, the assistant will not answer from here.
 */
import { request as openly, type RequestOptions } from 'node:http';
import { request as locked } from 'node:https';
import { isIPv6 } from 'node:net';
import { parseArgs } from 'node:util';

import {
  type Answer,
  checks,
  type Question,
  reasonOf,
  wrongInHerWords,
  wrongInTheLimits,
} from './what-is-asked.ts';

const {
  values: { at, ask: isAsking, knock: isKnocking },
  positionals: [address = 'https://bpaz.dev', ...others],
} = parseArgs({
  allowPositionals: true,
  options: {
    at: { type: 'string' },
    ask: { type: 'boolean', default: false },
    knock: { type: 'boolean', default: false },
  },
});
if (others.length > 0) throw new Error(`One site at a time, and not also ${others.join(', ')}`);
const site = new URL(address);
const hasLock = site.protocol === 'https:';
const patience = 30_000;

/** Goes to the address that it has been told, whatever the name leads to. */
const straight: Pick<RequestOptions, 'lookup'> = at
  ? {
      lookup(_, options, found) {
        const family = isIPv6(at) ? 6 : 4;
        if (options.all) found(null, [{ address: at, family }]);
        else found(null, at, family);
      },
    }
  : {};

interface Call extends Question {
  readonly body?: string;
  /** Called with each piece that comes, as it comes. */
  readonly onPiece?: () => void;
}

async function call({ path, headers = {}, at: where, body, onPiece }: Call): Promise<Answer> {
  const url = new URL(path, site);
  if (where === 'http') url.protocol = 'http:';
  if (where === 'www') url.hostname = `www.${url.hostname}`;
  const open = url.protocol === 'https:' ? locked : openly;
  const { promise, resolve, reject } = Promise.withResolvers<Answer>();
  const asked = open(
    url,
    { ...straight, method: body === undefined ? 'GET' : 'POST', headers, timeout: patience },
    (answered) => {
      const pieces: Buffer[] = [];
      answered.on('data', (piece: Buffer) => {
        pieces.push(piece);
        onPiece?.();
      });
      answered.on('error', reject);
      answered.on('end', () => {
        const all = Object.entries(answered.headers).map(
          ([name, value]) => [name, Array.isArray(value) ? value.join(', ') : value] as const,
        );
        resolve({
          status: answered.statusCode ?? 0,
          headers: Object.fromEntries(all),
          body: Buffer.concat(pieces).toString('utf8'),
        });
      });
    },
  );
  asked.on('timeout', () => asked.destroy(new Error('nobody answers')));
  asked.on('error', reject);
  asked.end(body);
  return promise;
}

const faults: string[] = [];
function say(what: string, wrong: string | null): void {
  if (wrong !== null) faults.push(what);
  console.log(wrong === null ? `✓ ${what}` : `✗ ${what}: ${wrong}`);
}

/** With no lock there is nothing to say of it, nor of its other name: it is somebody trying at home. */
const asked = checks.filter(
  ({ what, question }) => hasLock || (question.at === undefined && !what.includes('the lock')),
);
const answers = await Promise.all(
  asked.map(async ({ question, wrong }) => {
    try {
      return wrong(await call(question), site.host);
    } catch (error) {
      return reasonOf(error);
    }
  }),
);
for (const [index, { what }] of asked.entries()) say(what, answers[index] ?? null);

/** With nobody at the door there is nothing else to ask. */
const isThere = answers.includes(null);

if (isAsking && isThere) {
  const since = performance.now();
  const pieces: number[] = [];
  const question = {
    threadId: 'check-host',
    runId: 'check-host',
    state: {},
    messages: [{ id: '1', role: 'user', content: '¿Quién es Copita?' }],
    tools: [],
    context: [],
    forwardedProps: {},
  };
  await call({
    path: '/api/agent',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(question),
    onPiece: () => pieces.push(performance.now() - since),
  });
  say('the words of Jen, as she says them', wrongInHerWords(pieces));
}

if (isKnocking && isThere) {
  const statuses = await Promise.all(
    Array.from({ length: 70 }, async (_, index) => {
      const headers = { 'x-visitor-address': `203.0.113.${index}` };
      return (await call({ path: '/.well-known/agent-card.json', headers })).status;
    }),
  );
  say('nobody skips the limits by inventing an address', wrongInTheLimits(statuses));
}

const version = await call({ path: '/version.json' }).then(
  ({ body }) => body.trim(),
  () => 'nobody says which version it is',
);
console.log(`\n${site.host}${at ? ` at ${at}` : ''}: ${version}`);
if (faults.length > 0) {
  console.error(
    `${faults.length} things are not as the site needs them: docs/contributing/providers.md`,
  );
  process.exitCode = 1;
}
