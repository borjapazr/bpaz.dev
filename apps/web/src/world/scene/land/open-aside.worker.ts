import type { Closed } from './open-aside.ts';

/** Another thread, that only knows how to open one picture. `open-aside.ts` calls it and lets it go. */
addEventListener('message', ({ data: { file, how } }: MessageEvent<Closed>) => {
  void (async () => {
    try {
      const picture = await createImageBitmap(file, how);
      postMessage(picture, { transfer: [picture] });
    } catch {
      // The page tries by itself
      postMessage(null);
    }
  })();
});
