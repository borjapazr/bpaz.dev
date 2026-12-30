import { Vector2 } from 'three';

import type { Extension } from './extend-material.ts';

export interface Breeze {
  readonly extension: Extension;
  /** From 0, with no air at all, to 1, at full speed. */
  blow(strength: number, seconds: number): void;
}

/**
 * Long hair in the wind, for a head modelled on somebody who stands up and looks to the south: what hangs behind
 * goes back, and the longer it is the more it waves. In the vertex shader, so it costs nothing.
 */
export function createBreeze(): Breeze {
  const breeze = { value: new Vector2() };
  return {
    extension: {
      name: 'breeze',
      uniforms: { breeze },
      vertexHead: 'uniform vec2 breeze;',
      vertexBody: `{
        float hangs = 1.0 - smoothstep(0.42, 0.76, position.y);
        float loose = hangs * (1.0 - smoothstep(-0.07, 0.01, position.z)) * breeze.x;
        float wave = breeze.y * 8.0 + position.y * 15.0;
        transformed += loose * vec3(
          sin(wave + position.x * 9.0) * 0.032,
          0.05 + 0.02 * sin(wave * 0.7),
          -0.17 + 0.035 * sin(wave * 1.3 + position.x * 12.0)
        );
      }`,
    },
    blow(strength, seconds) {
      breeze.value.set(strength, seconds % 1000);
    },
  };
}
