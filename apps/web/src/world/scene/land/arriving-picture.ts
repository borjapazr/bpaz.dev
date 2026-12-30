import { DataTexture, type Texture, TextureLoader } from 'three';

import { insist } from '../../insist.ts';
import { worldFile } from '../../world-file.ts';

interface ArrivingPicture {
  /** For the shaders. It is always the same object, so whoever has it sees the picture when it comes. */
  readonly uniform: { value: Texture };
  /** It is here, or it will never be. */
  readonly settled: Promise<void>;
}

/**
 * A picture that a shader reads before it has arrived, or without it ever arriving. A shader with no picture reads black,
 * and black is rarely nothing: the sea was white foam up to the horizon. `meanwhile` is the grey that changes nothing.
 */
export function arrivingPicture(
  file: string,
  meanwhile: number,
  prepare: (picture: Texture) => void,
): ArrivingPicture {
  const plain = new DataTexture(new Uint8Array([meanwhile, meanwhile, meanwhile, 255]), 1, 1);
  prepare(plain);
  plain.needsUpdate = true;
  const uniform: { value: Texture } = { value: plain };
  async function arrive(): Promise<void> {
    try {
      const picture = await insist(() => new TextureLoader().loadAsync(worldFile(file)));
      prepare(picture);
      uniform.value = picture;
    } catch {
      console.warn(`The map goes on without ${file}`);
    }
  }
  return { uniform, settled: arrive() };
}
