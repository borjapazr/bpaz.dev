import { glob, readFile } from 'node:fs/promises';
import path from 'node:path';

import handler, { createServerEntry } from '@tanstack/react-start/server-entry';

import { answerInMarkdown, linksForAgents } from './agents/answer-in-markdown.ts';

/**
 * Pages are written once, when building, but the server does not look for them by itself: it
 * would draw each one again on every visit. This reads them all when it starts.
 */
async function readPages(folder: string): Promise<ReadonlyMap<string, string>> {
  const files = await Array.fromAsync(glob('**/index.html', { cwd: folder }));
  const pages = files.map(async (file) => {
    const html = await readFile(path.join(folder, file), 'utf8');
    return [`/${path.dirname(file)}`, html] as const;
  });
  return new Map(await Promise.all(pages));
}

// Empty while developing and while building, when there are no pages yet
const pages = await readPages(path.join(path.dirname(process.argv[1] ?? ''), '../public'));

export default createServerEntry({
  fetch(request, options) {
    const markdown = answerInMarkdown(request);
    if (markdown) return markdown;
    const { pathname } = new URL(request.url);
    const page = request.method === 'GET' ? pages.get(pathname) : undefined;
    if (page === undefined) return handler.fetch(request, options);
    return new Response(page, {
      headers: {
        'content-type': 'text/html; charset=utf-8',
        'cache-control': 'no-cache',
        link: linksForAgents(pathname),
        vary: 'accept',
      },
    });
  },
});
