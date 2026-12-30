import { DataTexture } from 'three';
import { describe, expect, it, vi } from 'vitest';

import { arrivingPicture } from './arriving-picture.ts';

describe('a picture that a shader reads before it is here', () => {
  it('is the colour that changes nothing, also when it never comes', async () => {
    // There is no network and no way to decode a picture where this runs, which is the worst that can happen
    const complaint = vi.spyOn(console, 'warn').mockReturnValue();
    const { uniform, settled } = arrivingPicture('shore.avif', 255, (picture) => {
      picture.generateMipmaps = false;
    });
    const before = uniform.value;
    await settled;
    expect(uniform.value).toBe(before);
    expect(before).toBeInstanceOf(DataTexture);
    expect(before.image).toMatchObject({ data: new Uint8Array([255, 255, 255, 255]) });
    expect(before.generateMipmaps).toBe(false);
    expect(complaint).toHaveBeenCalledWith(expect.stringContaining('shore.avif'));
  });
});
