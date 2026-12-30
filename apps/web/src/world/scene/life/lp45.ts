import { Float32BufferAttribute, type Group, Mesh, Vector3 } from 'three';

import { builtAfter, comesDownIn, turnOf } from '../../domain/life/self-built.ts';
import { findParts } from '../land/land-pieces.ts';
import type { Extension } from '../materials/extend-material.ts';

const built = { value: 0 };
/** From how high each part comes, in metres. */
const above = 9;

/** Each part comes down to its place at its turn. With everything built it costs nothing. */
export const buildsItself: Extension = {
  name: 'builds itself',
  uniforms: { built },
  shared: 'varying float placed;',
  vertexHead: 'attribute float turn; uniform float built;',
  vertexEnd: `placed = 1.0;
  if (built < 1.0) {
    float t = clamp((built - turn) / ${comesDownIn.toFixed(2)}, 0.0, 1.0);
    placed = smoothstep(0.0, 0.45, t);
    float left = 1.0 - t * t * (3.0 - 2.0 * t);
    mvPosition.xyz += mat3(viewMatrix) * vec3(0.0, ${above.toFixed(1)} * left * left, 0.0);
    gl_Position = t > 0.0 ? projectionMatrix * mvPosition : vec4(2.0, 2.0, 2.0, 1.0);
  }`,
  // It appears grain by grain, and never has to be transparent
  fragmentBody:
    'if (placed < 0.99 && fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) > placed) discard;',
};

/** Says to each part when it is its turn, from how high it is. */
function giveTurns(club: Group): void {
  const meshes: Mesh[] = [];
  club.traverse((object) => {
    if (object instanceof Mesh) meshes.push(object);
  });
  const point = new Vector3();
  const heights = meshes.map((mesh) => {
    const position = mesh.geometry.getAttribute('position');
    return Array.from(
      { length: position.count },
      (_, vertex) => point.fromBufferAttribute(position, vertex).applyMatrix4(mesh.matrixWorld).y,
    );
  });
  const all = heights.map((some) => [Math.min(...some), Math.max(...some)] as const);
  const lowest = Math.min(...all.map(([low]) => low));
  const highest = Math.max(...all.map(([, high]) => high));
  for (const [index, mesh] of meshes.entries()) {
    const mine = heights[index] ?? [];
    const corners = mesh.geometry.index?.array ?? mine.map((_, vertex) => vertex);
    const parts = findParts(corners, mine.length);
    const base = new Float32Array(mine.length).fill(Number.POSITIVE_INFINITY);
    for (const [vertex, y] of mine.entries()) {
      const part = parts[vertex] ?? 0;
      base[part] = Math.min(base[part] ?? y, y);
    }
    const turns = Float32Array.from(parts, (part) => {
      const own = Math.abs(Math.sin(part * 12.9898) * 43_758.5453) % 1;
      return turnOf(base[part] ?? lowest, lowest, highest, own);
    });
    mesh.geometry.setAttribute('turn', new Float32BufferAttribute(turns, 1));
  }
}

/**
 * Its neon was pink, as in every film. The one of a disco of the nineties in Ordes is of gold and electric
 * blue: what was pink is now one, and what was violet, the other.
 */
export const goldenNeon: Extension = {
  name: 'golden neon',
  fragmentHead: `vec3 nightColours(vec3 ink) {
      float most = max(ink.r, max(ink.g, ink.b));
      // How pink it is: red and blue, and no green between them
      float pink = smoothstep(0.03, 0.14, min(ink.r, ink.b) - ink.g);
      float isWarm = smoothstep(0.75, 1.15, ink.r / max(ink.b, 0.001));
      vec3 gold = vec3(1.0, 0.44, 0.05);
      vec3 blue = vec3(0.03, 0.22, 0.95);
      vec3 neon = mix(blue, gold, isWarm) * most;
      return mix(ink, neon, pink);
    }`,
  fragmentBody: 'diffuseColor.rgb = nightColours(diffuseColor.rgb);',
  fragmentGlow: 'totalEmissiveRadiance = nightColours(totalEmissiveRadiance);',
};

export interface Lp45 {
  /** Moves the works on. Says if something has moved, and if its shadow is another one. */
  build(elapsed: number, isNight: boolean): { readonly moved: boolean; readonly shadow: boolean };
}

/**
 * The nightclub of Ordes. It closed years ago, so on the map it is only there at night: it builds
 * itself when the fiesta starts, and by day there is an empty lot.
 */
export function createLp45(club: Group, { isThere }: { readonly isThere: boolean }): Lp45 {
  giveTurns(club);
  built.value = isThere ? 1 : 0;
  club.visible = isThere;
  let hasShadow = !isThere;
  /** The shadow of what is still in the air would be on the ground before it. */
  function cast(shadow: boolean): boolean {
    if (shadow === hasShadow) return false;
    hasShadow = shadow;
    club.traverse((object) => {
      object.castShadow = shadow;
    });
    return true;
  }
  cast(isThere);
  return {
    build(elapsed, isNight) {
      const next = builtAfter(built.value, elapsed, isNight);
      const moved = next !== built.value;
      built.value = next;
      club.visible = next > 0;
      return { moved, shadow: cast(next === 1) };
    },
  };
}
