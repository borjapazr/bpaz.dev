import { CustomBlending, OneFactor, ZeroFactor } from 'three';

/**
 * Light is added to whatever is behind, also to the page: while the map is being built the canvas is empty. With
 * `AdditiveBlending` a dim light covers the page as well, and over a dark sheet it is black.
 */
export const lightOverPage = {
  blending: CustomBlending,
  blendSrc: OneFactor,
  blendDst: OneFactor,
  blendSrcAlpha: ZeroFactor,
  blendDstAlpha: OneFactor,
} as const;
