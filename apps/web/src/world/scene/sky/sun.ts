import {
  DepthTexture,
  DirectionalLight,
  type DirectionalLightShadow,
  LessEqualCompare,
  LinearFilter,
  RedFormat,
  UnsignedShortType,
  WebGLRenderTarget,
} from 'three';

/** What of the map casts a shadow, in metres round the middle of it, as the sun sees it. */
const reach = { left: -112, right: 112, top: 118, bottom: -118, near: 10, far: 420 } as const;

/** The only light with a direction, and the shadows of all the map on one paper of so many dots on each side. */
export function createSun(dots: number): DirectionalLight {
  const sun = new DirectionalLight();
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(dots);
  Object.assign(sun.shadow.camera, reach);
  // three.js only does this when it makes the paper, and here it is ours: without it there was sun for ten metres
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.12;
  sun.target.position.set(18, 0, -4);
  return sun;
}

/**
 * What the shadows are drawn on. The one that three.js makes by itself takes eight bytes for each dot: four of a depth that
 * could tell apart two sheets of paper, and four of a colour that nobody looks at. Here they are two, that tell six
 * millimetres of the map, and one, because a card wants a colour to draw on. On a computer it goes from 128 MB to 48.
 */
export function shadowPaper({ mapSize: { x: side } }: DirectionalLightShadow): WebGLRenderTarget {
  const depth = new DepthTexture(side, side, UnsignedShortType);
  depth.name = 'shadows of the sun';
  // As three.js asks for it: the card compares, and softens the edge
  depth.compareFunction = LessEqualCompare;
  depth.minFilter = LinearFilter;
  depth.magFilter = LinearFilter;
  return new WebGLRenderTarget(side, side, { format: RedFormat, depthTexture: depth });
}
