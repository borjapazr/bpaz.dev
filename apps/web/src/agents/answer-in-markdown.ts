import { indexForAgents, markdownOf } from '@bpaz/content';

import { showDrafts } from '../shared/show-drafts.ts';

const extension = /\.md$/;
/** An agent that can choose asks for Markdown before HTML. No browser mentions it. */
const wantsMarkdown = /\btext\/markdown\b/;

const anHour = 'public, max-age=3600';

/** The page of an address, whether it is asked for as `/es/world/vigo.md` or with a header. */
function addressIn({ url, headers }: Request): string | null {
  const { pathname } = new URL(url);
  if (extension.test(pathname)) return pathname.replace(extension, '');
  return wantsMarkdown.test(headers.get('accept') ?? '') ? pathname : null;
}

/**
 * Every page is also Markdown, which an agent reads for a tenth of what the page costs, and
 * `/llms.txt` tells them all. Null when it is for a person.
 */
export function answerInMarkdown(request: Request): Response | null {
  if (request.method !== 'GET' && request.method !== 'HEAD') return null;
  const options = { drafts: showDrafts };
  if (new URL(request.url).pathname === '/llms.txt') {
    return new Response(indexForAgents(options), {
      headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': anHour },
    });
  }
  const address = addressIn(request);
  const text = address === null ? null : markdownOf(decodeURI(address), options);
  return text === null
    ? null
    : new Response(text, {
        headers: {
          'content-type': 'text/markdown; charset=utf-8',
          'cache-control': anHour,
          vary: 'accept',
          'access-control-allow-origin': '*',
        },
      });
}

/** What goes with each page, for the agents that read the headers and not the page. */
export function linksForAgents(pathname: string): string {
  return [
    `<${pathname}.md>; rel="alternate"; type="text/markdown"`,
    '</llms.txt>; rel="service-doc"; type="text/plain"',
    '</.well-known/ai-catalog.json>; rel="ai-catalog"; type="application/ai-catalog+json"',
    '</.well-known/api-catalog>; rel="api-catalog"',
  ].join(', ');
}
