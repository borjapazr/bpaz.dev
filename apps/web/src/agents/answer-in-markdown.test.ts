import { describe, expect, it } from 'vitest';

import { answerInMarkdown, linksForAgents } from './answer-in-markdown.ts';

const visit = (path: string, headers = {}) =>
  answerInMarkdown(new Request(`https://bpaz.dev${path}`, { headers }));

describe('pages for agents (AGT-01)', () => {
  it('gives a page as Markdown when its address ends in .md', async () => {
    const response = visit('/es/world/vigo.md');
    expect(response?.headers.get('content-type')).toBe('text/markdown; charset=utf-8');
    expect(await response?.text()).toMatch(/^# Vigo\n/);
  });

  it('gives it too when the agent asks for it with a header', async () => {
    const response = visit('/en/about', { accept: 'text/markdown, text/html;q=0.8' });
    expect(await response?.text()).toMatch(/^# /);
    expect(response?.headers.get('vary')).toBe('accept');
  });

  it('leaves people and what does not exist to the website', () => {
    expect(visit('/es', { accept: 'text/html,application/xhtml+xml,*/*;q=0.8' })).toBeNull();
    expect(visit('/es/nope.md')).toBeNull();
    expect(visit('/assets/main.js')).toBeNull();
  });

  it('tells where everything is in /llms.txt', async () => {
    const text = await visit('/llms.txt')?.text();
    expect(text).toMatch(/^# Borja Paz\n/);
    expect(text).toContain('https://bpaz.dev/en/about.md');
  });

  it('says in the headers where the Markdown and the catalogues are', () => {
    expect(linksForAgents('/es')).toContain('</es.md>; rel="alternate"; type="text/markdown"');
    expect(linksForAgents('/es')).toContain('rel="ai-catalog"');
  });
});
