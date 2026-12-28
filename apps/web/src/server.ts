import { createHash } from 'node:crypto';
import { glob, readFile } from 'node:fs/promises';
import path from 'node:path';

import handler, { createServerEntry } from '@tanstack/react-start/server-entry';

import { answerInMarkdown, linksForAgents } from './agents/answer-in-markdown.ts';

/**
 * Pages are written once, when building, but the server does not look for them by itself: it
 * would draw each one again on every visit. This reads them all when it starts. The map of the site is written
 * with them, and without this whoever follows `robots.txt` would find that it does not exist.
 */
interface Written {
  readonly text: string;
  readonly type: 'text/html' | 'application/xml';
  /** What it says, in a few letters: whoever already has it does not download it again. */
  readonly tag: string;
}

async function readPages(folder: string): Promise<ReadonlyMap<string, Written>> {
  const files = await Array.fromAsync(glob(['**/index.html', 'sitemap.xml'], { cwd: folder }));
  const pages = files.map(async (file) => {
    const text = await readFile(path.join(folder, file), 'utf8');
    const tag = `W/"${createHash('sha256').update(text).digest('hex').slice(0, 16)}"`;
    const isMap = file.endsWith('.xml');
    const type: Written['type'] = isMap ? 'application/xml' : 'text/html';
    return [`/${isMap ? file : path.dirname(file)}`, { text, type, tag }] as const;
  });
  return new Map(await Promise.all(pages));
}

// Empty while developing and while building, when there are no pages yet
const pages = await readPages(path.join(path.dirname(process.argv[1] ?? ''), '../public'));

export default createServerEntry({
  fetch(request, options) {
    const markdown = answerInMarkdown(request);
    if (markdown) return markdown;
    const { pathname, search } = new URL(request.url);
    // The same page with a bar at the end is the same page, and it always will be
    const bare = pathname.replace(/\/+$/, '');
    if (bare !== pathname && pages.has(bare)) {
      return new Response(null, { status: 308, headers: { location: `${bare}${search}` } });
    }
    const page = ['GET', 'HEAD'].includes(request.method) ? pages.get(pathname) : undefined;
    if (page === undefined) return handler.fetch(request, options);
    const isKnown = request.headers.get('if-none-match')?.includes(page.tag) ?? false;
    return new Response(isKnown || request.method === 'HEAD' ? null : page.text, {
      status: isKnown ? 304 : 200,
      headers: {
        'content-type': `${page.type}; charset=utf-8`,
        'cache-control': 'no-cache',
        etag: page.tag,
        ...(page.type === 'text/html' ? { link: linksForAgents(pathname) } : {}),
        vary: 'accept',
      },
    });
  },
});
