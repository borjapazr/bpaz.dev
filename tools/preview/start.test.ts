import { type ChildProcess, spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as rest } from 'node:timers/promises';

import { afterEach, describe, expect, it } from 'vitest';

const folder = mkdtempSync(join(tmpdir(), 'start-'));
/** Somebody who takes a while to wake up, and another while to answer. */
const program = (says: string) => {
  const file = join(folder, `${says}.mjs`);
  writeFileSync(
    file,
    `import { createServer } from 'node:http';
     setTimeout(() => createServer((_, answer) => setTimeout(() => answer.end('${says}'), 250)).listen(process.env.PORT, '127.0.0.1'), 400);`,
  );
  return file;
};
let running: ChildProcess | undefined;
/**
 * Each image takes three: its door, and a thousand more for who is behind it. Under 32768: from there on a computer gives
 * them by chance to whoever goes out, and one day somebody was already in ours.
 */
const ports = { opens: 21_100, leaves: 23_100 } as const;
const start = (port: number) => {
  running = spawn(process.execPath, [join(import.meta.dirname, '../../infra/start.mjs')], {
    env: {
      PORT: String(port),
      HOST: '127.0.0.1',
      WEB_FILE: program('website'),
      ASSISTANT_FILE: program('jen'),
    },
    stdio: 'ignore',
  });
  return running;
};
/** What somebody finds at the door: what it says, its error, or that nobody has opened yet. */
const knock = async (port: number, address = '/es') => {
  try {
    const answer = await fetch(`http://127.0.0.1:${port}${address}`);
    return answer.ok ? await answer.text() : answer.status;
  } catch {
    return 'closed';
  }
};

/** Everything that is found until somebody answers, one knock after another, as whoever is in front does. */
async function knockUntilItAnswers(port: number): Promise<ReadonlySet<string | number>> {
  const found = new Set<string | number>();
  /* oxlint-disable no-await-in-loop -- one after another */
  while (!found.has('website')) {
    // Nobody is going to open any more: better to know it now than to knock for a minute
    if (running?.exitCode !== null)
      throw new Error(`What the image starts has gone: ${running?.exitCode}`);
    found.add(await knock(port));
    await rest(20);
  }
  /* oxlint-enable no-await-in-loop */
  return found;
}

afterEach(() => {
  running?.kill('SIGKILL');
});

/** Three programs have to wake up for each one, and the computer may be busy with everything else. */
describe('what the image starts (OPS-06)', { timeout: 60_000 }, () => {
  it('opens its door when there is somebody behind it, and never answers with an error', async () => {
    const port = ports.opens;
    start(port);
    const found = await knockUntilItAnswers(port);
    // Closed is right, if somebody comes that soon. An error never is
    expect([...found].filter((what) => what !== 'closed')).toEqual(['website']);
    expect(await knock(port, '/api/health')).toBe('jen');
  });

  it('answers to whoever is inside before it goes', async () => {
    const port = ports.leaves;
    const image = start(port);
    await knockUntilItAnswers(port);
    const last = knock(port);
    await rest(60);
    const gone = once(image, 'exit');
    image.kill('SIGTERM');
    expect(await last).toBe('website');
    expect(await gone).toEqual([0, null]);
  });
});
