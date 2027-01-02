import type { Locale } from '@bpaz/contracts';
import rehypeShiki from '@shikijs/rehype';
import type { Element, Root as HtmlRoot } from 'hast';
import { toString as htmlToString } from 'hast-util-to-string';
import type { Root as MarkdownRoot } from 'mdast';
import rehypeRaw from 'rehype-raw';
import rehypeSlug from 'rehype-slug';
import rehypeStringify from 'rehype-stringify';
import remarkDirective from 'remark-directive';
import remarkFrontmatter from 'remark-frontmatter';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import { unified } from 'unified';
import { visit } from 'unist-util-visit';
import { parse as parseYaml } from 'yaml';
import type { z } from 'zod';

import {
  articleSchema,
  frontMatterSchema,
  type Heading,
  type WrittenArticle,
} from '../src/articles/article.ts';
import { pageFrontMatterSchema, type WrittenPage } from '../src/pages/written-page.ts';

const wordsPerMinute = 220;

/** Blocks between `:::name` and `:::`. */
const blocks: Readonly<Record<string, string>> = {
  /** What can go wrong. */
  warning: 'aside',
  /** Something said by the way. */
  note: 'aside',
  /** A list of numbers that are worth seeing: `**188** comments`. */
  figures: 'div',
};

/** `:light[these words]`, under the marker, which is the light of the lighthouse. Two or three words, and few times. */
const strokes: Readonly<Record<string, string>> = {
  light: 'mark',
  /** With a circle round it, made by hand. A number or two words, and one in each article. */
  circle: 'span',
};

/** What nobody sees of the sources, and a screen reader says. */
const notes: Readonly<
  Record<Locale, { readonly title: string; readonly back: (note: number) => string }>
> = {
  es: { title: 'Fuentes', back: (note) => `Volver al texto, fuente ${note}` },
  gl: { title: 'Fontes', back: (note) => `Volver ao texto, fonte ${note}` },
  en: { title: 'Sources', back: (note) => `Back to the text, source ${note}` },
};

/** The arrow that goes back to the text. As a letter, a phone makes a blue button of its own out of it. */
const wayBack = (): Element => ({
  type: 'element',
  tagName: 'svg',
  properties: { viewBox: '0 0 24 24', ariaHidden: 'true' },
  children: [
    {
      type: 'element',
      tagName: 'path',
      properties: { d: 'M9 6 4 11l5 5M4 11h11a4.500 4.500 0 0 1 0 9h-3' },
      children: [],
    },
  ],
});

/** Any other name is a typo, and says so. */
function highlights() {
  return (tree: MarkdownRoot) => {
    visit(tree, 'containerDirective', (node) => {
      const hName = blocks[node.name];
      if (hName === undefined) throw new Error(`Unknown block ":::${node.name}"`);
      node.data = { hName, hProperties: { className: [node.name] } };
    });
    visit(tree, ['textDirective', 'leafDirective'], (node) => {
      if (node.type !== 'textDirective' && node.type !== 'leafDirective') return;
      const hName = strokes[node.name];
      if (hName === undefined) throw new Error(`Unknown mark ":${node.name}"`);
      node.data = { hName, hProperties: { className: [node.name] } };
    });
    // Whoever goes round a word with a pen takes the comma too. Outside, it would be left alone after the circle
    visit(tree, 'textDirective', (node, index, parent) => {
      if (node.name !== 'circle' || index === undefined) return;
      const next = parent?.children[index + 1];
      if (next?.type !== 'text') return;
      const [mark] = /^[.,;:]/.exec(next.value) ?? [];
      if (mark === undefined) return;
      node.children.push({ type: 'text', value: mark });
      next.value = next.value.slice(1);
    });
  };
}

/** The same text without its marks, for who reads it as Markdown: an agent has no use for a marker. */
export function withoutMarks(source: string): string {
  return source
    .replaceAll(/^:::.*\n?/gm, '')
    .replaceAll(
      new RegExp(`:(?:${Object.keys(strokes).join('|')})\\[((?:[^[\\]]|\\[[^\\]]*\\])*)\\]`, 'g'),
      '$1',
    );
}

/** What a title says goes in a box of its own, so that the pen can go under its last line. See `PartTitle`, on the web. */
function titlesOfParts() {
  return (tree: HtmlRoot) => {
    visit(tree, 'element', (node) => {
      if (node.tagName !== 'h2' || node.properties['id'] === 'footnote-label') return;
      node.children = [
        { type: 'element', tagName: 'span', properties: {}, children: node.children },
      ];
    });
  };
}

/** Tables scroll inside their own box, so a narrow screen never scrolls the whole page. */
function scrollableTables() {
  return (tree: HtmlRoot) => {
    visit(tree, 'element', (node, index, parent) => {
      if (node.tagName !== 'table' || index === undefined || !parent) return undefined;
      const box: Element = {
        type: 'element',
        tagName: 'div',
        properties: { className: ['table'], tabIndex: 0 },
        children: [node],
      };
      parent.children[index] = box;
      return index + 1;
    });
  };
}

function externalLinks() {
  return (tree: HtmlRoot) => {
    visit(tree, 'element', (node) => {
      const href = node.properties['href'];
      if (node.tagName !== 'a' || typeof href !== 'string' || !href.startsWith('http')) return;
      node.properties['target'] = '_blank';
      node.properties['rel'] = ['noopener'];
    });
  };
}

function headingsOf(tree: HtmlRoot): Heading[] {
  const headings: Heading[] = [];
  visit(tree, 'element', (node) => {
    const id = node.properties['id'];
    if (node.tagName !== 'h2' || typeof id !== 'string' || id.startsWith('footnote')) return;
    headings.push({ id, text: htmlToString(node) });
  });
  return headings;
}

const copy: Readonly<Record<Locale, string>> = { es: 'Copiar', gl: 'Copiar', en: 'Copy' };

/** What is said of a block of code, and a button to take it. The page listens to it: `ReadingText`. */
function headedCode(locale: Locale) {
  return () => (tree: HtmlRoot) => {
    visit(tree, 'element', (node, index, parent) => {
      // Whoever has the page translated does not want the programs translated too
      if (node.tagName === 'pre' || node.tagName === 'code') node.properties['translate'] = 'no';
      const [code] = node.children;
      if (node.tagName !== 'pre' || index === undefined || !parent) return undefined;
      if (code?.type !== 'element' || code.tagName !== 'code') return undefined;
      const said: unknown = code.data && 'meta' in code.data ? code.data.meta : '';
      const title = /title="([^"]+)"/.exec(String(said))?.[1];
      if (title === undefined) return undefined;
      parent.children[index] = {
        type: 'element',
        tagName: 'figure',
        properties: { className: ['code'] },
        children: [
          {
            type: 'element',
            tagName: 'figcaption',
            properties: {},
            children: [
              { type: 'text', value: title },
              {
                type: 'element',
                tagName: 'button',
                properties: { type: 'button', dataCopy: '' },
                children: [{ type: 'text', value: copy[locale] }],
              },
            ],
          },
          node,
        ],
      };
      return index + 1;
    });
  };
}

/** What each part says, for whoever looks for something: from a title to the next one. */
function sectionsOf(tree: HtmlRoot): WrittenPage['sections'] {
  const sections: { title: string; text: string }[] = [];
  for (const node of tree.children) {
    if (node.type !== 'element') continue;
    if (node.tagName === 'h2') sections.push({ title: htmlToString(node), text: '' });
    else {
      const last = sections.at(-1);
      // Code is to be copied, and not to be read aloud
      if (last && node.tagName !== 'figure') {
        last.text = `${last.text} ${htmlToString(node)}`.replaceAll(/\s+/g, ' ').trim();
      }
    }
  }
  return sections;
}

async function compile<Front>(source: string, locale: Locale, schema: z.ZodType<Front>) {
  const processor = unified()
    .use(remarkParse)
    .use(remarkFrontmatter)
    .use(remarkGfm)
    .use(remarkDirective)
    .use(highlights)
    .use(remarkRehype, {
      allowDangerousHtml: true,
      footnoteLabelTagName: 'h2',
      footnoteLabel: notes[locale].title,
      footnoteBackLabel: (index) => notes[locale].back(index + 1),
      footnoteBackContent: wayBack,
    })
    // Before the next one, which forgets what is said of each block
    .use(headedCode(locale))
    .use(rehypeRaw)
    .use(rehypeSlug)
    .use(titlesOfParts)
    .use(scrollableTables)
    .use(externalLinks)
    // No languages beforehand: it would read the grammar of every one it knows
    .use(rehypeShiki, {
      theme: 'night-owl',
      defaultLanguage: 'text',
      langs: [],
      lazy: true,
      // Its grey for comments cannot be read by everybody
      colorReplacements: { '#637777': '#93a7a7' },
    })
    .use(rehypeStringify);

  const markdown = processor.parse(source);
  const [first] = markdown.children;
  if (first?.type !== 'yaml') throw new Error('The article has no front matter');
  const front = schema.parse(parseYaml(first.value));

  const html = await processor.run(markdown);
  const text = htmlToString(html).replaceAll(/\s+/g, ' ').trim();

  return {
    front,
    headings: headingsOf(html),
    sections: sectionsOf(html),
    html: processor.stringify(html),
    text,
  };
}

export async function compileArticle(
  source: string,
  identity: Pick<WrittenArticle, 'slug' | 'locale'>,
): Promise<WrittenArticle> {
  const { front, headings, html, text } = await compile(source, identity.locale, frontMatterSchema);
  return articleSchema.parse({
    ...front,
    ...identity,
    minutes: Math.max(1, Math.round(text.split(' ').length / wordsPerMinute)),
    headings,
    html,
  });
}

/** A page that is written as an article is, and is not one: it has no date and is not in any list. */
export async function compilePage(source: string, locale: Locale): Promise<WrittenPage> {
  const { front, headings, sections, html } = await compile(source, locale, pageFrontMatterSchema);
  return { ...front, headings, sections, html };
}
