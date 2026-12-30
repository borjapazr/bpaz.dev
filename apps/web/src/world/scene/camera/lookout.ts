import { InstancedMesh, type Line, type Mesh, type PerspectiveCamera, Sphere } from 'three';

import type { Point3 } from '../../domain/camera.ts';
import { awayFrom, isAlmostTheSame, type Sight } from '../../domain/levels.ts';
import { ballAround } from '../../domain/whereabouts.ts';

/** Room round somebody who moves, in metres: an arm that goes up, a splash, and what a shader bends. */
const room = 0.6;
/** Smaller than nothing: whoever is not anywhere is in no picture. */
const nowhere = -1;

/**
 * Copies of something that move. three.js works out what they take the first time that it draws them, and from then on
 * they would vanish before the eyes of whoever looks at them somewhere else. The way out used to be to draw them
 * always: in the square of Frades that was four of each ten drawings, all of things behind whoever looks. Here they
 * answer with where they are at that moment.
 */
export function roams<Flock extends InstancedMesh>(flock: Flock): Flock {
  const ball = new Sphere();
  let [seen, many] = [-1, -1];
  flock.geometry.computeBoundingSphere();
  const { center, radius } = flock.geometry.boundingSphere ?? ball;
  const reach = center.length() + radius;
  Object.defineProperty(flock, 'boundingSphere', {
    get() {
      const { array, version } = flock.instanceMatrix;
      if (version === seen && flock.count === many) return ball;
      [seen, many] = [version, flock.count];
      const around = ballAround(array, many, reach);
      if (around) ball.center.copy(around);
      ball.radius = around ? around.radius + room : nowhere;
      return ball;
    },
  });
  return flock;
}

/**
 * Something that bends in its shader or changes its shape, and never leaves a place. Where that is, as its own mesh
 * counts it: its points say nothing.
 */
export function staysWithin(mesh: Mesh | Line, middle: Point3, radius: number): void {
  const ball = new Sphere();
  ball.center.copy(middle);
  ball.radius = radius;
  if (mesh instanceof InstancedMesh) mesh.boundingSphere = ball;
  else mesh.geometry.boundingSphere = ball;
}

export interface Lookout {
  /** The same one always, with other numbers: it is asked thousands of times. */
  readonly sight: Sight;
  /** From where the next picture is made. Says whether it is another one, or almost the same. */
  look(camera: PerspectiveCamera, dotsHigh: number): boolean;
  /** Whether any of something round is in the picture. */
  readonly sees: (x: number, y: number, z: number, radius: number) => boolean;
}

type Numbers<Few extends readonly number[]> = { -readonly [Index in keyof Few]: number };

function createSight() {
  const ahead: Numbers<Sight['ahead']> = [0, 0, -1];
  const right: Numbers<Sight['right']> = [1, 0, 0];
  const up: Numbers<Sight['up']> = [0, 1, 0];
  const sides: Numbers<Sight['sides']> = [-1, 1, -1, 1];
  return { x: 0, y: 0, z: 0, ahead, right, up, sides, dots: 0 } satisfies Sight;
}

function aim(
  sight: ReturnType<typeof createSight>,
  { matrixWorld: { elements: m }, projectionMatrix: { elements: lens } }: PerspectiveCamera,
  dotsHigh: number,
): void {
  const { ahead, right, up, sides } = sight;
  const [wide, , , , , high, , , across, over] = lens;
  [sight.x, sight.y, sight.z] = [m[12], m[13], m[14]];
  [right[0], right[1], right[2]] = [m[0], m[1], m[2]];
  [up[0], up[1], up[2]] = [m[4], m[5], m[6]];
  [ahead[0], ahead[1], ahead[2]] = [-m[8], -m[9], -m[10]];
  // The middle of the screen is not where the camera looks: a card covers a part of it
  [sides[0], sides[1]] = [(-1 + across) / wide, (1 + across) / wide];
  [sides[2], sides[3]] = [(-1 + over) / high, (1 + over) / high];
  sight.dots = (dotsHigh * high) / 2;
}

/** From where the map is looked at, for whoever is one of hundreds and has to know whether they are in the picture. */
export function createLookout(): Lookout {
  const [sight, last] = [createSight(), createSight()];
  return {
    sight,
    look(camera, dotsHigh) {
      aim(sight, camera, dotsHigh);
      if (isAlmostTheSame(sight, last)) return false;
      aim(last, camera, dotsHigh);
      return true;
    },
    sees: (x, y, z, radius) => awayFrom(sight, x, y, z, radius) >= 0,
  };
}
