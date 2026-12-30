/** What is waited before asking again, in milliseconds. A tunnel is longer than a bad moment. */
const waits = [600, 1800, 4000];

const wait = (time: number) =>
  new Promise((resolve) => {
    setTimeout(resolve, time);
  });

/** The phone says that it has no network at all: there is nothing to ask until it comes back. */
async function untilThereIsNetwork(): Promise<void> {
  if (navigator.onLine) return;
  await new Promise((resolve) => {
    addEventListener('online', resolve, { once: true });
  });
}

/**
 * Asks for something of the map and does not give up at the first no. Whoever comes in from a train loses the network for
 * some seconds, and what was asked for then never came: there was no map, although the network was back.
 */
export async function insist<Asked>(ask: () => Promise<Asked>): Promise<Asked> {
  for (const time of waits) {
    try {
      // One after another: that is what insisting is
      // eslint-disable-next-line no-await-in-loop
      return await ask();
    } catch {
      // eslint-disable-next-line no-await-in-loop
      await Promise.all([wait(time), untilThereIsNetwork()]);
    }
  }
  return ask();
}
