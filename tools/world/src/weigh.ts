/**
 * Writes in `layers.ts` what each layer weighs on its way to the browser.
 *
 * Usage: pnpm --filter @bpaz/world-tools weigh
 */
import { readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { brotliCompressSync, constants } from 'node:zlib';

const web = path.join(import.meta.dirname, '../../../apps/web');
const list = path.join(web, 'src/world/layers.ts');
const pieces = path.join(web, 'public/world');

async function weightOf(layer: string): Promise<number> {
  const piece = brotliCompressSync(await readFile(path.join(pieces, `${layer}.glb`)), {
    params: { [constants.BROTLI_PARAM_QUALITY]: 9 },
  });
  const picture = await stat(path.join(pieces, `${layer}.avif`)).catch(() => null);
  return Math.round((piece.length + (picture?.size ?? 0)) / 1024);
}

let text = await readFile(list, 'utf8');
let total = 0;
for (const [line, layer = ''] of text.matchAll(/file: '([\da-z-]+)', weight: \d+/g)) {
  const weight = await weightOf(layer);
  total += weight;
  text = text.replace(line, `file: '${layer}', weight: ${weight}`);
}
await writeFile(list, text);
console.log(`The whole world travels in ${total} KB`);
