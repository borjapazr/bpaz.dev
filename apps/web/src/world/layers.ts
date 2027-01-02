export interface Layer {
  readonly file: LayerFile;
  /** Kilobytes that travel, with its picture if it has one. Checked by `layers.test.ts`. */
  readonly weight: number;
  /**
   * The ones of its version from afar, in `public/world/far`, for the pieces that have one. It is the one that arrives
   * first. The whole one comes later, when somebody is near: see `scene/land/two-versions.ts`.
   */
  readonly far?: number;
  /** Pieces that come down from the sky when they arrive. The ground never moves. */
  readonly arrives: 'at-once' | 'from-above';
  readonly castsShadow: boolean;
  /** There are things that are only there by day, or by night. */
  readonly only?: 'day' | 'night';
}

export type LayerFile =
  | 'ground'
  | 'rivers'
  | 'beyond'
  | 'roads'
  | 'ways'
  | 'lighthouse'
  | 'letters'
  | 'cave'
  | 'nature'
  | 'santiago'
  | 'arteixo'
  | 'vigo'
  | 'coruna'
  | 'ordes'
  | 'village'
  | 'stones'
  | 'fiesta'
  | 'antenna'
  | 'details'
  | 'borja'
  | 'copita'
  | 'grelos'
  | 'seller'
  | 'lp45'
  | 'lp45-lot'
  | 'grass'
  | 'own';

/**
 * The world by layers, in order of arrival. With the first ones the map can already be explored;
 * the rest arrive while the visitor looks around, in the order in which the entrance builds them.
 */
export const layers: readonly Layer[] = [
  { file: 'ground', weight: 863, far: 302, arrives: 'at-once', castsShadow: true },
  { file: 'rivers', weight: 26, arrives: 'at-once', castsShadow: false },
  { file: 'beyond', weight: 165, arrives: 'at-once', castsShadow: false },
  { file: 'roads', weight: 366, far: 200, arrives: 'at-once', castsShadow: true },
  { file: 'letters', weight: 157, arrives: 'from-above', castsShadow: true },
  { file: 'santiago', weight: 457, far: 236, arrives: 'from-above', castsShadow: true },
  { file: 'ordes', weight: 266, far: 86, arrives: 'from-above', castsShadow: true },
  { file: 'village', weight: 219, far: 115, arrives: 'from-above', castsShadow: true },
  { file: 'stones', weight: 258, far: 170, arrives: 'from-above', castsShadow: true },
  { file: 'ways', weight: 69, far: 40, arrives: 'from-above', castsShadow: true },
  { file: 'nature', weight: 124, arrives: 'at-once', castsShadow: true },
  { file: 'arteixo', weight: 452, far: 231, arrives: 'from-above', castsShadow: true },
  { file: 'cave', weight: 79, far: 33, arrives: 'from-above', castsShadow: true },
  { file: 'details', weight: 496, far: 165, arrives: 'from-above', castsShadow: true },
  { file: 'lighthouse', weight: 79, far: 34, arrives: 'from-above', castsShadow: true },
  { file: 'antenna', weight: 67, arrives: 'from-above', castsShadow: true },
  { file: 'coruna', weight: 240, far: 118, arrives: 'from-above', castsShadow: true },
  { file: 'vigo', weight: 495, far: 214, arrives: 'from-above', castsShadow: true },
  { file: 'fiesta', weight: 202, far: 87, arrives: 'from-above', castsShadow: true },
  { file: 'borja', weight: 120, arrives: 'at-once', castsShadow: true },
  { file: 'copita', weight: 53, arrives: 'at-once', castsShadow: false },
  { file: 'grelos', weight: 95, far: 28, arrives: 'from-above', castsShadow: true },
  { file: 'seller', weight: 48, far: 2, arrives: 'from-above', castsShadow: true },
  { file: 'lp45', weight: 128, arrives: 'at-once', castsShadow: true, only: 'night' },
  { file: 'lp45-lot', weight: 37, arrives: 'at-once', castsShadow: true, only: 'day' },
  { file: 'grass', weight: 109, arrives: 'at-once', castsShadow: false },
];

/** Who is looking, and from how far. */
interface Seen {
  readonly isAfar: boolean;
  readonly isInHand: boolean;
}

/**
 * The picture of the ground has twenty-two million dots, and once it is open it takes more than a hundred megabytes. From
 * afar a quarter of them is enough, and in a hand there is no room for the big one. Neither for the one of the land around,
 * that is only seen from very high.
 */
function pictureOf(file: LayerFile, { isAfar, isInHand }: Seen): string | null {
  if (file === 'ground') return isAfar || isInHand ? 'far/ground.avif' : 'ground.avif';
  if (file === 'beyond') return isInHand ? 'far/beyond.avif' : 'beyond.avif';
  return null;
}

/** The files of a layer in `public/world`: what it is, and what it wears if it has a picture. */
export function filesOf(
  { file, far }: Layer,
  { isAfar, isInHand }: Seen,
): { readonly model: string; readonly picture: string | null } {
  const isFar = isAfar && far !== undefined;
  return {
    model: `${isFar ? 'far/' : ''}${file}.glb`,
    picture: pictureOf(file, { isAfar: isFar, isInHand }),
  };
}

/** One that is only on the computer of who works on the map. See `build/serve-own-layer.ts`. */
export const ownLayer: Layer = {
  file: 'own',
  weight: 0,
  arrives: 'from-above',
  castsShadow: true,
};

/** With these on screen the visitor can start moving. */
export const layersToStart = 4;
