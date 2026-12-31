import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { openAside } from './open-aside.ts';

class Bitmap {
  readonly from: string;
  constructor(from: string) {
    this.from = from;
  }
}
const closed = { file: new Blob(['a picture']), how: { premultiplyAlpha: 'none' } } as const;

/** Another thread that answers, or that breaks, and that says if it was let go. */
function threadThat(answers: () => Event) {
  const said = { wasLetGo: false };
  class Thread extends EventTarget {
    postMessage() {
      this.dispatchEvent(answers());
    }
    terminate() {
      said.wasLetGo = true;
    }
  }
  vi.stubGlobal('Worker', Thread);
  return said;
}

describe('a big picture (PRF-12)', () => {
  beforeEach(() => {
    vi.stubGlobal('ImageBitmap', Bitmap);
    vi.stubGlobal('createImageBitmap', async () => Promise.resolve(new Bitmap('here')));
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('is opened in another thread, that is let go afterwards', async () => {
    const thread = threadThat(() => new MessageEvent('message', { data: new Bitmap('aside') }));
    expect(await openAside(closed)).toMatchObject({ from: 'aside' });
    expect(thread.wasLetGo).toBe(true);
  });

  it('is opened here if that thread cannot, or does not even begin', async () => {
    const thread = threadThat(() => new MessageEvent('message', { data: null }));
    expect(await openAside(closed)).toMatchObject({ from: 'here' });
    expect(thread.wasLetGo).toBe(true);
    threadThat(() => new Event('error'));
    expect(await openAside(closed)).toMatchObject({ from: 'here' });
    vi.stubGlobal('Worker', undefined);
    expect(await openAside(closed)).toMatchObject({ from: 'here' });
  });
});
