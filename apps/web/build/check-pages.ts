import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { brotliCompressSync } from 'node:zlib';

import { otherFiles, prerenderedPages } from '../src/shared/i18n/prerendered-pages.ts';

/**
 * Every page has to be written, or there is no site. The tool that writes them says that all went well also when it could
 * not write a single one: inside a container it happened, and the image was a site that drew each page when asked.
 */
const root = resolve(import.meta.dirname, '../.output/public');
const missing = [
  ...prerenderedPages.map(({ path }) => `${path}/index.html`),
  ...otherFiles,
  '/sitemap.xml',
].filter((file) => !existsSync(`${root}${file}`));

if (missing.length > 0) {
  console.error(
    `${missing.length} pages have not been written:\n${missing.slice(0, 10).join('\n')}`,
  );
  process.exit(1);
}

/** What is seen when somebody shares a page. An article that is new has none until it is made, and nobody would notice. */
const unseen = prerenderedPages.flatMap(({ path }) => {
  const html = readFileSync(`${root}${path}/index.html`, 'utf8');
  const picture = /property="og:image" content="https:\/\/bpaz\.dev([^"?]+)\?v=[\da-f]{8}"/.exec(
    html,
  )?.[1];
  return picture && existsSync(`${root}${picture}`) ? [] : [`${path}: ${picture ?? 'none'}`];
});
if (unseen.length > 0) {
  console.error(
    `These pages have no picture to be shared. \`pnpm banner\` makes it:\n${unseen.join('\n')}`,
  );
  process.exit(1);
}

/**
 * What somebody downloads to read a page: its HTML, its styles, its code and its letters. Everything else can wait. For a
 * while every page brought all the articles whole, in the three languages, and nobody noticed: each one that was written
 * made all of them heavier. See docs/architecture/performance.md.
 */
const mostToRead = 300_000;
const travels = (text: string | Buffer): number => brotliCompressSync(text).length;
const known = new Map<string, number>();
function weightOf(file: string): number {
  const before = known.get(file);
  if (before !== undefined) return before;
  const whole = readFileSync(`${root}${file}`);
  // Letters are packed already
  const weight = file.endsWith('.woff2') ? whole.length : travels(whole);
  known.set(file, weight);
  return weight;
}

const weights = prerenderedPages
  .filter(({ path }) => !path.includes('/world'))
  .map(({ path }) => {
    const html = readFileSync(`${root}${path}/index.html`, 'utf8');
    const files = new Set(html.match(/\/assets\/[\w.-]+\.(?:js|css|woff2)/g));
    return { path, weight: [...files].reduce((sum, file) => sum + weightOf(file), travels(html)) };
  })
  .toSorted((one, other) => other.weight - one.weight);
const inKilobytes = (weight: number) => `${Math.round(weight / 1000)} KB`;
const tooHeavy = weights.filter(({ weight }) => weight > mostToRead);
if (tooHeavy.length > 0) {
  console.error(
    `These pages weigh more than ${inKilobytes(mostToRead)}:\n${tooHeavy.map(({ path, weight }) => `${path}: ${inKilobytes(weight)}`).join('\n')}`,
  );
  process.exit(1);
}
const [heaviest] = weights;
if (heaviest)
  console.warn(`The heaviest page to read is ${heaviest.path}: ${inKilobytes(heaviest.weight)}`);
