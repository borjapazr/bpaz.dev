/**
 * Tells Bing, and the others that listen to https://www.indexnow.org, which pages there are. Google does not: it reads
 * the map of the site. Without `--send` it only says what it would send.
 *
 * Usage: node tools/search/tell-search-engines.ts [--send]
 */
import { parseArgs } from 'node:util';

const { send: isSending } = parseArgs({
  options: { send: { type: 'boolean', default: false } },
}).values;
const host = 'bpaz.dev';
/** Not a secret: it is published on the site to show that whoever sends this can write on it. */
const key = 'c666fc0fbb6d12a538a9f1340b672daa';

async function read(path: string): Promise<string> {
  const response = await fetch(`https://${host}/${path}`);
  if (!response.ok) throw new Error(`${path} answered ${response.status}: is the site on the air?`);
  return response.text();
}

const [map, published] = await Promise.all([read('sitemap.xml'), read(`${key}.txt`)]);
if (published.trim() !== key) throw new Error('The key of the site is another one');
const urlList = [...map.matchAll(/<loc>(.*?)<\/loc>/g)].flatMap(([, url]) => (url ? [url] : []));
console.log(`${urlList.length} pages, from ${urlList[0]} to ${urlList.at(-1)}`);

if (isSending) {
  const { status } = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'content-type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host, key, keyLocation: `https://${host}/${key}.txt`, urlList }),
  });
  // 202 is that they have it and still have to look at the key
  console.log(status === 200 || status === 202 ? 'They know now' : `They said ${status}`);
} else console.log('Nothing has been sent. Add --send when the site is on the air');
