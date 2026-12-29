import type { LineBetween } from './outlines.ts';
import type { Matter, Scene } from './scene.ts';

/** The lines that go where one thing ends and another one begins. */
export type OutlineKind =
  | 'coast'
  | 'shore'
  | 'road'
  | 'horizon'
  | 'ridge'
  | 'wall'
  | 'leaf'
  | 'leaf-inside'
  | 'rock'
  | 'rock-inside';

/** What lies on the ground: between two of these there is no step, and the line is their edge. */
const flat = new Set<Matter>(['ground', 'road', 'river', 'sea']);
/** Metres between one thing and what is behind it, for somebody to draw where the first one ends. */
const steps = { ridge: 2.2, wall: 0.32, leaf: 0.12, leaves: 0.7, rocks: 0.5, crack: 0.9 } as const;

/** Between two pieces of the same thing: where a hill hides its other side, or a rock folds. */
function within(here: Matter, gap: number, deep: number): OutlineKind | null {
  if (here === 'ground' || here === 'beyond') {
    return gap > Math.max(steps.ridge, deep * 0.02) ? 'ridge' : null;
  }
  return here === 'rock' && gap > steps.crack ? 'rock-inside' : null;
}

function onTheGround(here: Matter, there: Matter): OutlineKind {
  if (here === 'sea' || there === 'sea') return 'coast';
  return here === 'river' || there === 'river' ? 'shore' : 'road';
}

/** `here` is what is in front. What has edges draws itself, and it does it better: `edges.ts`. */
function kindFor(here: Matter, there: Matter, gap: number): OutlineKind | null {
  if (here === 'work') return null;
  if (here === 'masonry') return gap > steps.wall ? 'wall' : null;
  if (here === 'leaf') {
    if (there === 'leaf') return gap > steps.leaves ? 'leaf-inside' : null;
    return gap > steps.leaf ? 'leaf' : null;
  }
  if (here === 'rock') {
    if (there !== 'rock') return 'rock';
    return gap > steps.rocks ? 'rock-inside' : null;
  }
  if (there === 'rock' && gap < steps.rocks) return 'rock';
  if (flat.has(here) && flat.has(there) && gap < 3) return onTheGround(here, there);
  if (gap <= steps.ridge || (here === 'beyond' && there === 'ground')) return null;
  return there === 'sky' ? 'horizon' : 'ridge';
}

export function linesOf({ matterOf }: Scene): LineBetween<OutlineKind> {
  return (one, other, oneDeep, otherDeep) => {
    const isNear = oneDeep <= otherDeep;
    const here = matterOf(isNear ? one : other);
    const gap = Math.abs(oneDeep - otherDeep);
    return one === other
      ? within(here, gap, oneDeep)
      : kindFor(here, matterOf(isNear ? other : one), gap);
  };
}
