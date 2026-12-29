import { glob, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import { brotliCompress, constants } from 'node:zlib';

const compress = promisify(brotliCompress);

/**
 * The pieces of the world lose almost half of their weight on the way to the browser. Nitro
 * compresses text by itself, but it does not know that a GLB can also be compressed.
 */
export async function compressWorld(publicFolder: string): Promise<void> {
  const files = await Array.fromAsync(glob('world/**/*.glb', { cwd: publicFolder }));
  await Promise.all(
    files.map(async (name) => {
      const file = path.join(publicFolder, name);
      const packed = await compress(await readFile(file), {
        params: { [constants.BROTLI_PARAM_QUALITY]: 9 },
      });
      await writeFile(`${file}.br`, packed);
    }),
  );
}
