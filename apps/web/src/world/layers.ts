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
  { file: 'ground', weight: 875, arrives: 'at-once', castsShadow: true },
  { file: 'rivers', weight: 17, arrives: 'at-once', castsShadow: false },
  { file: 'beyond', weight: 202, arrives: 'at-once', castsShadow: false },
  { file: 'roads', weight: 370, arrives: 'at-once', castsShadow: true },
  { file: 'lighthouse', weight: 91, arrives: 'from-above', castsShadow: true },
  { file: 'letters', weight: 188, arrives: 'from-above', castsShadow: true },
  { file: 'cave', weight: 79, arrives: 'from-above', castsShadow: true },
  { file: 'nature', weight: 377, arrives: 'at-once', castsShadow: true },
  { file: 'santiago', weight: 554, arrives: 'from-above', castsShadow: true },
  { file: 'arteixo', weight: 421, arrives: 'from-above', castsShadow: true },
  { file: 'vigo', weight: 917, arrives: 'from-above', castsShadow: true },
  { file: 'coruna', weight: 269, arrives: 'from-above', castsShadow: true },
  { file: 'ordes', weight: 318, arrives: 'from-above', castsShadow: true },
  { file: 'stones', weight: 350, arrives: 'from-above', castsShadow: true },
  { file: 'fiesta', weight: 246, arrives: 'from-above', castsShadow: true },
  { file: 'antenna', weight: 72, arrives: 'from-above', castsShadow: true },
  { file: 'details', weight: 561, arrives: 'from-above', castsShadow: true },
  { file: 'grass', weight: 573, arrives: 'at-once', castsShadow: false },
];

/** With these on screen the visitor can start moving. */
export const layersToStart = 4;
