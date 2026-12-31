import type { Point3 } from '../../domain/camera.ts';
import type { HeightMap } from '../../domain/height-map.ts';
import { add, lengthOf, reachBall } from '../../domain/vector.ts';

/** Something that answers when it is pressed, and nobody says so. */
export interface Toy {
  /** How far along a look it is, or null when the look does not find it. */
  find(eye: Point3, way: Point3): number | null;
  touch(at: Point3, way: Point3): void;
}

/** From far away small things are a bit bigger for a finger than they are. */
const fingertip = 0.011;

/** A toy that is more or less a ball. Its centre is asked for each time, because some run. */
export function roundToy(centre: () => Point3, radius: number, touch: () => void): Toy {
  return {
    find(eye, way) {
      const at = centre();
      const away = lengthOf(add(at, eye, -1));
      return reachBall(eye, way, at, Math.max(radius, away * fingertip));
    },
    touch,
  };
}

/** A toy that is not always there: nobody can press it meanwhile. */
export const toyWhile = (isThere: () => boolean, toy: Toy): Toy => ({
  find: (eye, way) => (isThere() ? toy.find(eye, way) : null),
  touch: (at, way) => {
    toy.touch(at, way);
  },
});

export interface Toys {
  add(...toys: readonly Toy[]): void;
  /** What happens if somebody presses there, or null. */
  find(eye: Point3, way: Point3): (() => void) | null;
}

/** The map of heights is as thick as a hedge: what it says is in front has to be clearly in front. */
const slack = 7;

/** Everything on the map that can be played with. The nearest one wins, and never through a hill. */
export function createToys(tops: HeightMap): Toys {
  const all: Toy[] = [];
  return {
    add(...toys) {
      all.push(...toys);
    },
    find(eye, way) {
      let nearest: { readonly toy: Toy; readonly away: number } | null = null;
      for (const toy of all) {
        const away = toy.find(eye, way);
        if (away !== null && away < (nearest?.away ?? Infinity)) nearest = { toy, away };
      }
      if (!nearest) return null;
      const { toy, away } = nearest;
      const wall = tops.hit(eye, way);
      if (wall && lengthOf(add(wall, eye, -1)) < away - slack) return null;
      return () => {
        toy.touch(add(eye, way, away), way);
      };
    },
  };
}
