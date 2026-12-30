export interface Layer {
  readonly file: LayerFile;
  /** Kilobytes that travel, with its picture if it has one. Checked by `layers.test.ts`. */
  readonly weight: number;
  /**
   * The ones of its version from afar, in `public/world/far`, for the pieces that have one. It is the one that arrives
   * first. The whole one comes later, when somebody is near: see `scene/two-versions.ts`.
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
  { file: 'ground', weight: 863, far: 308, arrives: 'at-once', castsShadow: true },
  { file: 'rivers', weight: 26, arrives: 'at-once', castsShadow: false },
  { file: 'beyond', weight: 165, arrives: 'at-once', castsShadow: false },
  { file: 'roads', weight: 367, far: 166, arrives: 'at-once', castsShadow: true },
  { file: 'letters', weight: 157, arrives: 'from-above', castsShadow: true },
  { file: 'santiago', weight: 457, far: 128, arrives: 'from-above', castsShadow: true },
  { file: 'ordes', weight: 269, far: 74, arrives: 'from-above', castsShadow: true },
  { file: 'village', weight: 219, far: 55, arrives: 'from-above', castsShadow: true },
  { file: 'stones', weight: 257, far: 110, arrives: 'from-above', castsShadow: true },
  { file: 'ways', weight: 58, far: 14, arrives: 'from-above', castsShadow: true },
  { file: 'nature', weight: 125, arrives: 'at-once', castsShadow: true },
  { file: 'arteixo', weight: 451, far: 124, arrives: 'from-above', castsShadow: true },
  { file: 'cave', weight: 79, far: 13, arrives: 'from-above', castsShadow: true },
  { file: 'details', weight: 497, far: 121, arrives: 'from-above', castsShadow: true },
  { file: 'lighthouse', weight: 80, far: 25, arrives: 'from-above', castsShadow: true },
  { file: 'antenna', weight: 67, arrives: 'from-above', castsShadow: true },
  { file: 'coruna', weight: 240, far: 75, arrives: 'from-above', castsShadow: true },
  { file: 'vigo', weight: 521, far: 163, arrives: 'from-above', castsShadow: true },
  { file: 'fiesta', weight: 202, far: 56, arrives: 'from-above', castsShadow: true },
  { file: 'borja', weight: 120, arrives: 'at-once', castsShadow: true },
  { file: 'copita', weight: 66, arrives: 'at-once', castsShadow: false },
  { file: 'grelos', weight: 95, far: 18, arrives: 'from-above', castsShadow: true },
  { file: 'seller', weight: 48, far: 8, arrives: 'from-above', castsShadow: true },
  { file: 'lp45', weight: 128, arrives: 'at-once', castsShadow: true, only: 'night' },
  { file: 'lp45-lot', weight: 37, arrives: 'at-once', castsShadow: true, only: 'day' },
  { file: 'grass', weight: 109, arrives: 'at-once', castsShadow: false },
];

/** Who is looking, and from how far. */
interface Seen {
  readonly isAfar: boolean;
  readonly isPhone: boolean;
}

/**
 * The picture of the ground has twenty-two million dots, and once it is open it takes more than a hundred megabytes. From
 * afar a quarter of them is enough, and a phone has no more than seven hundred dots of width: it never needs the big one.
 * Neither does it need the big one of the land around, that is only seen from very high.
 */
function pictureOf(file: LayerFile, { isAfar, isPhone }: Seen): string | null {
  if (file === 'ground') return isAfar || isPhone ? 'far/ground.avif' : 'ground.avif';
  if (file === 'beyond') return isPhone ? 'far/beyond.avif' : 'beyond.avif';
  return null;
}

/** The files of a layer in `public/world`: what it is, and what it wears if it has a picture. */
export function filesOf(
  { file, far }: Layer,
  { isAfar, isPhone }: Seen,
): { readonly model: string; readonly picture: string | null } {
  const isFar = isAfar && far !== undefined;
  return {
    model: `${isFar ? 'far/' : ''}${file}.glb`,
    picture: pictureOf(file, { isAfar: isFar, isPhone }),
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
