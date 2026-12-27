import { Group, type Object3D } from 'three';

/**
 * A part that turns round its joint, given from the origin of whoever has it. Packing leaves each part
 * centred on itself: turning it as it comes, the legs came out of the body.
 */
export function hinge(whole: Object3D, joint: readonly [number, number, number], name: string) {
  const at = new Group();
  at.position.set(...joint);
  whole.add(at);
  const part = whole.getObjectByName(name);
  if (part) at.attach(part);
  return at;
}
