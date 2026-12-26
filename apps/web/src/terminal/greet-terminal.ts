import { profile } from '@bpaz/content';

const terminals = /^(?:curl|wget|httpie|xh)\b/i;

/** Somebody who arrives with `curl bpaz.dev` gets the profile as data instead of a page. */
export function greetTerminal(request: Request): Response | null {
  if (!terminals.test(request.headers.get('user-agent') ?? '')) return null;
  return new Response(`${JSON.stringify(profile, null, 2)}\n`, {
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      vary: 'user-agent',
    },
  });
}
