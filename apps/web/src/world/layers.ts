export interface Layer {
  readonly file: string;
  /** Kilobytes that travel, with its picture if it has one. Checked by `layers.test.ts`. */
  readonly weight: number;
  /** Pieces that come down from the sky when they arrive. The ground never moves. */
  readonly arrives: 'at-once' | 'from-above';
  readonly castsShadow: boolean;
}

/**
 * The world by layers, in order of arrival. With the first ones the map can already be explored;
 * the rest arrive while the visitor looks around.
 */
export const layers: readonly Layer[] = [
  { file: 'ground', weight: 894, arrives: 'at-once', castsShadow: true },
  { file: 'rivers', weight: 17, arrives: 'at-once', castsShadow: false },
  { file: 'beyond', weight: 202, arrives: 'at-once', castsShadow: false },
  { file: 'roads', weight: 328, arrives: 'at-once', castsShadow: true },
  { file: 'lighthouse', weight: 85, arrives: 'from-above', castsShadow: true },
  { file: 'letters', weight: 179, arrives: 'from-above', castsShadow: true },
  { file: 'nature', weight: 344, arrives: 'at-once', castsShadow: true },
  { file: 'santiago', weight: 496, arrives: 'from-above', castsShadow: true },
  { file: 'arteixo', weight: 385, arrives: 'from-above', castsShadow: true },
  { file: 'vigo', weight: 855, arrives: 'from-above', castsShadow: true },
  { file: 'coruna', weight: 249, arrives: 'from-above', castsShadow: true },
  { file: 'ordes', weight: 300, arrives: 'from-above', castsShadow: true },
  { file: 'stones', weight: 407, arrives: 'from-above', castsShadow: true },
  { file: 'fiesta', weight: 233, arrives: 'from-above', castsShadow: true },
  { file: 'antenna', weight: 69, arrives: 'from-above', castsShadow: true },
  { file: 'details', weight: 624, arrives: 'from-above', castsShadow: true },
  { file: 'grass', weight: 569, arrives: 'at-once', castsShadow: false },
];

/** With these on screen the visitor can start moving. */
export const layersToStart = 4;
