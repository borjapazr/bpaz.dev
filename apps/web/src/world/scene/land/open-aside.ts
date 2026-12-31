/** A picture as it travels, and how it has to be opened. */
export interface Closed {
  readonly file: Blob;
  readonly how: ImageBitmapOptions;
}

/** What comes out of the other thread, or null if it could not. */
async function askAside(worker: Worker, closed: Closed): Promise<ImageBitmap | null> {
  return new Promise((resolve) => {
    worker.addEventListener('message', ({ data }: MessageEvent<unknown>) => {
      resolve(data instanceof ImageBitmap ? data : null);
    });
    // Its code did not arrive, or this browser does not know how to do it there
    worker.addEventListener('error', () => {
      resolve(null);
    });
    // oxlint-disable-next-line unicorn/require-post-message-target-origin -- that is for other windows, and this is a thread
    worker.postMessage(closed);
  });
}

/**
 * Opens a big picture without the page noticing. Chrome does it aside by itself, but Safari does it where everything else
 * happens: the ground is of twenty-two million points, and just when the map had opened all of it stood still for a third
 * of a second. The other thread lives as long as it takes, and what it leaves changes hands without being copied.
 */
export async function openAside(closed: Closed): Promise<ImageBitmap> {
  if (typeof Worker !== 'undefined') {
    const worker = new Worker(new URL('open-aside.worker.ts', import.meta.url), { type: 'module' });
    const picture = await askAside(worker, closed);
    worker.terminate();
    if (picture) return picture;
  }
  return createImageBitmap(closed.file, closed.how);
}
