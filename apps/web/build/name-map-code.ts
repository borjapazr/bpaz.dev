import { glob, writeFile } from 'node:fs/promises';
import path from 'node:path';

/**
 * The code of the map has a name that changes with it, and only the map knows it. Who brings it ahead while somebody
 * reads, `src/world/ahead`, finds it here.
 */
export async function nameMapCode(publicFolder: string): Promise<void> {
  const [file, ...others] = await Array.fromAsync(
    glob('assets/run-world-*.js', { cwd: publicFolder }),
  );
  if (file === undefined || others.length > 0)
    throw new Error('The code of the map is not one file called `run-world`');
  await writeFile(path.join(publicFolder, 'ahead.json'), JSON.stringify({ code: `/${file}` }));
}
