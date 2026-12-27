export interface Layer {
  readonly file: LayerFile;
  /** Kilobytes that travel, with its picture if it has one. Checked by `layers.test.ts`. */
  readonly weight: number;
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
  { file: 'ground', weight: 863, arrives: 'at-once', castsShadow: true },
  { file: 'rivers', weight: 26, arrives: 'at-once', castsShadow: false },
  { file: 'beyond', weight: 165, arrives: 'at-once', castsShadow: false },
  { file: 'roads', weight: 365, arrives: 'at-once', castsShadow: true },
  { file: 'letters', weight: 156, arrives: 'from-above', castsShadow: true },
  { file: 'santiago', weight: 526, arrives: 'from-above', castsShadow: true },
  { file: 'ordes', weight: 317, arrives: 'from-above', castsShadow: true },
  { file: 'village', weight: 211, arrives: 'from-above', castsShadow: true },
  { file: 'stones', weight: 252, arrives: 'from-above', castsShadow: true },
  { file: 'ways', weight: 56, arrives: 'from-above', castsShadow: true },
  { file: 'nature', weight: 137, arrives: 'at-once', castsShadow: true },
  { file: 'arteixo', weight: 415, arrives: 'from-above', castsShadow: true },
  { file: 'cave', weight: 79, arrives: 'from-above', castsShadow: true },
  { file: 'details', weight: 439, arrives: 'from-above', castsShadow: true },
  { file: 'lighthouse', weight: 83, arrives: 'from-above', castsShadow: true },
  { file: 'antenna', weight: 72, arrives: 'from-above', castsShadow: true },
  { file: 'coruna', weight: 264, arrives: 'from-above', castsShadow: true },
  { file: 'vigo', weight: 836, arrives: 'from-above', castsShadow: true },
  { file: 'fiesta', weight: 246, arrives: 'from-above', castsShadow: true },
  { file: 'borja', weight: 120, arrives: 'at-once', castsShadow: true },
  { file: 'copita', weight: 66, arrives: 'at-once', castsShadow: false },
  { file: 'grelos', weight: 109, arrives: 'from-above', castsShadow: true },
  { file: 'seller', weight: 48, arrives: 'from-above', castsShadow: true },
  { file: 'lp45', weight: 128, arrives: 'at-once', castsShadow: true, only: 'night' },
  { file: 'lp45-lot', weight: 37, arrives: 'at-once', castsShadow: true, only: 'day' },
  { file: 'grass', weight: 108, arrives: 'at-once', castsShadow: false },
];

/** One that is only on the computer of who works on the map. See `build/serve-own-layer.ts`. */
export const ownLayer: Layer = {
  file: 'own',
  weight: 0,
  arrives: 'from-above',
  castsShadow: true,
};

/** With these on screen the visitor can start moving. */
export const layersToStart = 4;
