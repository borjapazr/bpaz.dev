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

import {
  type Article,
  articleSchema,
  frontMatterSchema,
  type Heading,
} from '../src/articles/article.ts';

const wordsPerMinute = 220;

/** `:::warning` becomes a highlighted note. Any other directive is a typo, and says so. */
function notes() {
  return (tree: MarkdownRoot) => {
    visit(tree, 'containerDirective', (node) => {
      if (node.name !== 'warning') throw new Error(`Unknown block ":::${node.name}"`);
      node.data = { hName: 'aside', hProperties: { className: ['warning'] } };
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

export async function compileArticle(
  source: string,
  identity: Pick<Article, 'slug' | 'locale'>,
): Promise<Article> {
  const processor = unified()
    .use(remarkParse)
    .use(remarkFrontmatter)
    .use(remarkGfm)
    .use(remarkDirective)
    .use(notes)
    .use(remarkRehype, { allowDangerousHtml: true, footnoteLabelTagName: 'h2' })
    .use(rehypeRaw)
    .use(rehypeSlug)
    .use(scrollableTables)
    .use(externalLinks)
    // No languages beforehand: it would read the grammar of every one it knows
    .use(rehypeShiki, { theme: 'night-owl', defaultLanguage: 'text', langs: [], lazy: true })
    .use(rehypeStringify);

  const markdown = processor.parse(source);
  const [first] = markdown.children;
  if (first?.type !== 'yaml') throw new Error('The article has no front matter');
  const frontMatter = frontMatterSchema.parse(parseYaml(first.value));

  const html = await processor.run(markdown);
  const text = htmlToString(html).replaceAll(/\s+/g, ' ').trim();

  return articleSchema.parse({
    ...frontMatter,
    ...identity,
    minutes: Math.max(1, Math.round(text.split(' ').length / wordsPerMinute)),
    headings: headingsOf(html),
    html: processor.stringify(html),
    text,
  });
}
