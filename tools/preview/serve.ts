/**
 * The site as it will be in production, on this computer and for the phone of whoever is on the same wifi:
 * built, with Jen behind. It is what has to be tried on a phone, because
 * the one of `pnpm dev` arrives in hundreds of files. It starts what the image starts: `infra/start.mjs`.
 *
 * Usage: `pnpm preview:phone [--built] [--dev-jen]`
 *
 * - `--built`: what is already built.
 * - `--dev-jen`: the Jen of `pnpm dev:claude`, that has to be running in another terminal. Without it she
 *   talks if there is a key in the variables, and if not she looks in her notes.
 *
 * `PORT` is another port than 3100.
 */
import { spawn, spawnSync } from 'node:child_process';
import { networkInterfaces } from 'node:os';
import path from 'node:path';
import { parseArgs } from 'node:util';

const root = path.join(import.meta.dirname, '../..');
const off = { type: 'boolean', default: false } as const;
const { built: isBuilt, 'dev-jen': hasDevJen } = parseArgs({
  options: { built: off, 'dev-jen': off },
}).values;
const port = process.env['PORT'] ?? '3100';

if (!isBuilt) {
  const { status } = spawnSync('pnpm', ['build'], { cwd: root, stdio: 'inherit' });
  if (status !== 0) process.exit(status ?? 1);
}

const site = spawn(process.execPath, [path.join(root, 'infra/start.mjs')], {
  stdio: 'inherit',
  env: {
    ...process.env,
    PORT: port,
    NODE_ENV: 'production',
    WEB_FILE: path.join(root, 'apps/web/.output/server/index.mjs'),
    ...(hasDevJen
      ? { ASSISTANT_FILE: '', ASSISTANT_PORT: '3001' }
      : {
          ASSISTANT_FILE: path.join(root, 'apps/assistant/dist/main.mjs'),
          DATABASE_FILE: path.join(root, 'apps/assistant/assistant.sqlite'),
        }),
  },
});
site.on('exit', (code) => process.exit(code ?? 0));
for (const signal of ['SIGINT', 'SIGTERM'] as const) process.on(signal, () => site.kill());

const addresses = Object.values(networkInterfaces())
  .flatMap((all) => all ?? [])
  .filter(({ family, internal }) => family === 'IPv4' && !internal)
  .map(({ address }) => address);
console.log(`On this computer:  http://localhost:${port}`);
for (const address of addresses) console.log(`On your phone:     http://${address}:${port}`);
