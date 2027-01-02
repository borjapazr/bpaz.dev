/**
 * What the site needs from whoever hosts it and from whoever is in front, whoever they are, as somebody sees it from
 * outside. Each one is a question and what is wrong with its answer. Why each of them: `docs/contributing/providers.md`.
 */
export interface Question {
  readonly path: string;
  readonly headers?: Readonly<Record<string, string>>;
  /** Another name of the same site, or the same one without a lock. */
  readonly at?: 'www' | 'http';
}

export interface Answer {
  readonly status: number;
  readonly headers: Readonly<Record<string, string | undefined>>;
  readonly body: string;
}

export interface Check {
  readonly what: string;
  readonly question: Question;
  /** In one sentence, or null if it is right. */
  readonly wrong: (answer: Answer, host: string) => string | null;
}

const person = {
  accept: 'text/html',
  'accept-encoding': 'br, gzip',
  'user-agent': 'Mozilla/5.0 (check-host)',
};
/** They are written by the site. If one is missing, somebody on the way has taken it, or has written over it. */
const ours = [
  'content-security-policy',
  'x-content-type-options',
  'referrer-policy',
  'permissions-policy',
  'cross-origin-opener-policy',
  'cross-origin-embedder-policy',
] as const;

/** Each one says it with a header of its own: `HIT` is the word of all of them. */
function isKept({ headers }: Answer): boolean {
  const said = ['cf-cache-status', 'x-cache', 'x-cache-status', 'cdn-cache'].map(
    (name) => headers[name] ?? '',
  );
  return Number(headers['age'] ?? 0) > 0 || said.some((word) => /\bhit\b/i.test(word));
}
const isOf = ({ headers }: Answer, type: string) =>
  (headers['content-type'] ?? '').startsWith(type);
const isPacked = ({ headers }: Answer) => headers['content-encoding'] !== undefined;
const leadsTo = ({ status, headers }: Answer, address: string) =>
  status >= 300 && status < 400 && headers['location'] === address;

export const checks: readonly Check[] = [
  {
    what: 'a page, with its protection',
    question: { path: '/es', headers: person },
    wrong(answer) {
      if (answer.status !== 200) return `it answers ${answer.status}`;
      const lost = ours.filter((name) => !answer.headers[name]);
      if (lost.length > 0) return `without ${lost.join(', ')}`;
      if (!answer.headers['content-security-policy']?.includes("default-src 'self'"))
        return 'its content-security-policy is of somebody else';
      return isPacked(answer) ? null : 'it travels without being compressed';
    },
  },
  {
    what: 'nobody keeps a page',
    question: { path: '/es/about', headers: person },
    wrong: (answer) =>
      isKept(answer) ? 'somebody on the way keeps it, and a new version would not be seen' : null,
  },
  {
    what: 'the same address in Markdown, for an agent',
    question: { path: '/es/about', headers: { accept: 'text/markdown' } },
    wrong: (answer) =>
      isOf(answer, 'text/markdown')
        ? null
        : 'it gets the page of a person: it is kept by its address',
  },
  {
    what: 'the front door, for a program',
    question: { path: '/', headers: { accept: '*/*', 'user-agent': 'curl/8' } },
    wrong: (answer) => (isOf(answer, 'application/json') ? null : 'it does not get the profile'),
  },
  {
    what: 'the front door, for a person, in their language',
    question: { path: '/', headers: { ...person, 'accept-language': 'gl' } },
    wrong: ({ status, headers }) =>
      status >= 300 && status < 400 && (headers['location'] ?? '').endsWith('/gl')
        ? null
        : 'it does not lead to the page in Galician',
  },
  {
    what: 'a piece of the map, for a year',
    question: { path: '/world/buoys.glb?v=check', headers: { 'accept-encoding': 'br, gzip' } },
    wrong(answer) {
      if (answer.status !== 200) return `it answers ${answer.status}`;
      if (!answer.headers['cache-control']?.includes('immutable'))
        return 'somebody has changed for how long it is kept';
      return isPacked(answer) ? null : 'it travels without being compressed';
    },
  },
  {
    what: 'what is not there',
    question: { path: '/es/nobody-has-written-this', headers: person },
    wrong: ({ status }) => (status === 404 ? null : `it answers ${status}, and not 404`),
  },
  {
    what: 'the map of the site',
    question: { path: '/sitemap.xml' },
    wrong: (answer) =>
      answer.status === 200 && answer.body.includes('<urlset') ? null : 'it is not there',
  },
  {
    what: 'Jen, behind /api',
    question: { path: '/api/health' },
    wrong: ({ status, body }) =>
      status === 200 && body.includes('"ok"') ? null : 'nobody answers there',
  },
  {
    what: 'the lock is asked for, always',
    question: { path: '/es', headers: person },
    wrong: ({ headers }) =>
      headers['strict-transport-security'] ? null : 'without strict-transport-security',
  },
  {
    what: 'without the lock, it leads to the one with it',
    question: { path: '/es', at: 'http' },
    wrong: (answer, host) =>
      leadsTo(answer, `https://${host}/es`) ? null : `it answers ${answer.status}`,
  },
  {
    what: 'www leads to the short one',
    question: { path: '/es', at: 'www' },
    wrong: (answer, host) =>
      leadsTo(answer, `https://${host}/es`) ? null : `it answers ${answer.status}`,
  },
];

/** When each piece of what Jen says came, in milliseconds. All at once is somebody who waits for the end to give it. */
export function wrongInHerWords(pieces: readonly number[]): string | null {
  if (pieces.length === 0) return 'she says nothing';
  const last = pieces.at(-1) ?? 0;
  const first = pieces[0] ?? 0;
  return pieces.length > 3 && last - first > 150
    ? null
    : 'her words come all at once: somebody on the way keeps them until the end';
}

/** Many calls in a row, each one saying that it is of another visitor. */
export const wrongInTheLimits = (statuses: readonly number[]): string | null =>
  statuses.includes(429)
    ? null
    : 'whoever invents an address has no limits: whoever is in front has to write X-Visitor-Address';

/** Why nobody has answered. When a door is closed in every address of a name, the error comes with no words: only its code. */
export function reasonOf(error: unknown): string {
  const code = error instanceof Error && 'code' in error ? String(error.code) : '';
  const words = error instanceof Error ? error.message : String(error);
  return words || code || 'nobody answers';
}
