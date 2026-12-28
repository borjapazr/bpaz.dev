import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

import { feeds, prerenderedPages } from '../src/shared/i18n/prerendered-pages.ts';

/**
 * Every page has to be written, or there is no site. The tool that writes them says that all went well also when it could
 * not write a single one: inside a container it happened, and the image was a site that drew each page when asked.
 */
const root = resolve(import.meta.dirname, '../.output/public');
const missing = [
  ...prerenderedPages.map(({ path }) => `${path}/index.html`),
  ...feeds,
  '/sitemap.xml',
].filter((file) => !existsSync(`${root}${file}`));

if (missing.length > 0) {
  console.error(
    `${missing.length} pages have not been written:\n${missing.slice(0, 10).join('\n')}`,
  );
  process.exit(1);
}
