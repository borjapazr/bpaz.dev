/** What is wrong and where, for the sweeps: each one only has to know how to look at one thing. */
export interface Sweep {
  readonly say: (fault: string, where: string) => void;
}

/**
 * Looks at everything, some at a time so that the computer can still be used, and says each fault once with where it has
 * been seen. With one of them the program ends badly.
 */
export async function sweep<Job>(
  name: string,
  jobs: readonly Job[],
  atOnce: number,
  look: (job: Job, sweep: Sweep) => Promise<void>,
): Promise<void> {
  const began = performance.now();
  const seen = new Map<string, string[]>();
  const say = (fault: string, where: string) => {
    seen.set(fault, [...(seen.get(fault) ?? []), where]);
  };
  const waiting = [...jobs];
  await Promise.all(
    Array.from({ length: atOnce }, async () => {
      for (let job = waiting.shift(); job; job = waiting.shift()) {
        // oxlint-disable-next-line no-await-in-loop -- one after another
        await look(job, { say });
      }
    }),
  );
  const most = [...seen].toSorted(([, one], [, other]) => other.length - one.length);
  for (const [fault, where] of most) {
    const times = String(where.length).padStart(4);
    console.log(`${times} ×  ${fault}\n        ${where.slice(0, 3).join(' · ')}`);
  }
  const seconds = Math.round((performance.now() - began) / 1000);
  console.log(`${seen.size} faults in ${jobs.length} ${name}, ${seconds} s`);
  process.exitCode = seen.size > 0 ? 1 : 0;
}
