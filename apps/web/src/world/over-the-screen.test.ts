import { describe, expect, it } from 'vitest';

import { overOf } from './over-the-screen.ts';

const phone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15';
const safari = `${phone} (KHTML, like Gecko) Version/27.0 Mobile/15E148 Safari/604.1`;
const chrome = `${phone} (KHTML, like Gecko) CriOS/159.0.8154.57 Mobile/15E148 Safari/604.1`;

describe('what is seen of the map under the bars of a phone (DEV-07)', () => {
  it('is all of it in Safari, standing up and lying down', () => {
    expect(overOf(safari, true, false).above).toBeGreaterThanOrEqual(62);
    expect(overOf(safari, true, false).below).toBeGreaterThanOrEqual(58);
    expect(overOf(safari, true, true).below).toBeGreaterThan(0);
  });

  it('is nothing where the bars are of paint, and nobody draws what is not seen', () => {
    const none = { above: 0, below: 0 };
    expect(overOf(chrome, true, false)).toEqual(none);
    expect(overOf('Mozilla/5.0 (Linux; Android 16) Chrome/160.0.0.0', false, false)).toEqual(none);
    expect(overOf('Mozilla/5.0 (Macintosh) Version/27.0 Safari/605.1.15', false, true)).toEqual(
      none,
    );
  });
});
