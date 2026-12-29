import type { CameraView } from '@bpaz/map-data';
import { describe, expect, it } from 'vitest';

import { cameraPosition, type OnScreen, type Point3 } from './camera.ts';
import { createGrip } from './grip.ts';
import { createHeightMap } from './height-map.ts';

/** Two hills with a valley between them, and the sea. */
const floorAt = (x: number, z: number) =>
  Math.max(0, 16 - Math.hypot(x - 20, z) * 0.5, 9 - Math.hypot(x + 20, z - 10) * 0.4);

const map = createHeightMap({ west: -70, east: 110, north: -110, south: 110 });
for (let x = -70; x < 110; x += 0.7) {
  for (let z = -110; z < 110; z += 0.7) {
    const point = { x, y: floorAt(x, z), z };
    map.cover(point, point, point);
  }
}
const finds = (from: Point3, way: Point3) => map.hit(from, way);

/** A house of six metres in the plain, and nothing more. */
const houseAt = (x: number, z: number) => (Math.abs(x + 45) < 4 && Math.abs(z + 20) < 4 ? 6 : 0);

/** Where on the screen something of the map is. */
function onScreen(view: CameraView, { x, y, z }: Point3): OnScreen {
  const eye = cameraPosition(view);
  const [sinA, cosA] = [Math.sin(view.azimuth), Math.cos(view.azimuth)];
  const [sinE, cosE] = [Math.sin(view.elevation), Math.cos(view.elevation)];
  const [dx, dy, dz] = [x - eye.x, y - eye.y, z - eye.z];
  const ahead = -dx * sinA * cosE - dy * sinE - dz * cosA * cosE;
  return {
    right: (dx * cosA - dz * sinA) / ahead,
    up: (-dx * sinA * sinE + dy * cosE - dz * cosA * sinE) / ahead,
  };
}

const start = (x: number, z: number, more: Partial<CameraView> = {}) =>
  createGrip(
    { x, y: floorAt(x, z) + 0.3, z, distance: 6, azimuth: 0.4, elevation: 0.45, ...more },
    { floorAt, roofAt: houseAt, finds },
  );
type Hand = ReturnType<typeof start>;

/** A finger that goes from one point of the screen to another in so many steps of sixteen milliseconds. */
function swipe(grip: Hand, from: OnScreen, to: OnScreen, steps = 20): void {
  for (let step = 0; step <= steps; step++) {
    const part = step / steps;
    grip.drag(
      {
        right: from.right + (to.right - from.right) * part,
        up: from.up + (to.up - from.up) * part,
      },
      step * 16,
    );
  }
}
const [left, right] = [
  { right: -0.1, up: -0.04 },
  { right: 0.1, up: -0.04 },
];
/** What a swipe across the screen moves, in metres. */
function moves(grip: Hand): number {
  const before = cameraPosition(grip.goal);
  swipe(grip, left, right);
  grip.stop();
  const after = cameraPosition(grip.goal);
  return Math.hypot(after.x - before.x, after.z - before.z);
}

describe('the hand on the map (NAV-24)', () => {
  it('has under the finger what it had when it touched it, on a slope too', () => {
    const grip = start(-14, 14);
    const { x, z } = grip.goal;
    // Somewhere on the map that is under the finger now
    grip.drag(left, 0);
    const before = grip.goal;
    const eye = cameraPosition(before);
    const way = { x: x - eye.x, y: floorAt(x, z) - eye.y, z: z - eye.z };
    const long = Math.hypot(way.x, way.y, way.z);
    const middle = finds(eye, { x: way.x / long, y: way.y / long, z: way.z / long });
    expect(middle).not.toBeNull();
    if (!middle) return;
    const was = onScreen(before, middle);
    swipe(grip, left, right);
    // All of the ground that is as far goes with the finger: what is in the middle has gone almost as much
    expect(onScreen(grip.goal, middle).right - was.right).toBeGreaterThan(0.14);
    expect(onScreen(grip.goal, middle).right - was.right).toBeLessThan(0.26);
  });

  it('moves as much after crossing a hill as before it', () => {
    const [here, there] = [start(-45, -40), start(20, -30, { azimuth: Math.PI })];
    // Over the highest one, and down to the sea on its other side
    for (let step = 0; step < 500 && there.goal.z < 60; step++) there.slide(0, 0.08);
    const { goal } = there;
    expect(goal.z).toBeGreaterThan(55);
    expect(goal.y - floorAt(goal.x, goal.z)).toBeLessThan(0.5);
    // A swipe is a part of how far the ground is, and it is the same part everywhere
    const parts = [here, there].map((grip) => moves(grip) / grip.goal.distance);
    expect(parts[1]).toBeCloseTo(parts[0] ?? 0, 1);
  });

  it('gets over any hill without getting stuck, and never inside of it', () => {
    const grip = start(20, 40, { azimuth: 0, elevation: 0.15 });
    let last = cameraPosition(grip.goal);
    for (let step = 0; step < 900 && grip.goal.z > -45; step++) {
      grip.slide(0, 0.04);
      const eye = cameraPosition(grip.goal);
      expect(eye.y).toBeGreaterThan(floorAt(eye.x, eye.z) + 0.4);
      // It climbs, and does not jump
      expect(Math.abs(eye.y - last.y)).toBeLessThan(0.9);
      last = eye;
    }
    expect(grip.goal.z).toBeLessThan(-40);
  });

  it('goes over a house and not through it, and climbs its wall without a jump', () => {
    const grip = start(-45, -8, { azimuth: 0, elevation: 0.3 });
    const eyes = [cameraPosition(grip.goal)];
    for (let step = 0; step < 400 && (eyes.at(-1)?.z ?? 0) > -30; step++) {
      grip.slide(0, 0.03);
      eyes.push(cameraPosition(grip.goal));
    }
    expect(eyes[0]?.y).toBeLessThan(3);
    expect(eyes.at(-1)?.z).toBeLessThan(-29);
    const overTheHouse = eyes.filter(({ x, z }) => houseAt(x, z) > 0).map(({ y }) => y);
    expect(overTheHouse.length).toBeGreaterThan(5);
    expect(Math.min(...overTheHouse)).toBeGreaterThan(6);
    // No more than four metres up for each one ahead, and a hair for the ground
    const climbs = eyes.slice(1).map((eye, step) => {
      const last = eyes[step] ?? eye;
      return eye.y - last.y - Math.hypot(eye.x - last.x, eye.z - last.z) * 4.5;
    });
    expect(Math.max(...climbs)).toBeLessThan(0.05);
  });

  it('gets out little by little of where a place is looked at from', () => {
    const inside = start(-45, -20, { azimuth: 0, elevation: 0.3 });
    const was = cameraPosition(inside.goal).y;
    inside.slide(0.004, 0);
    expect(cameraPosition(inside.goal).y - was).toBeLessThan(0.2);
  });

  it('goes on when it is let go in full swing, and stops when it is touched', () => {
    const grip = start(-45, -40);
    swipe(grip, left, right, 8);
    grip.letGo(8 * 16 + 5);
    expect(grip.isSwinging).toBe(true);
    const thrown = cameraPosition(grip.goal);
    for (let frame = 0; frame < 12; frame++) grip.swingOn(1 / 60);
    const later = cameraPosition(grip.goal);
    expect(Math.hypot(later.x - thrown.x, later.z - thrown.z)).toBeGreaterThan(0.2);
    grip.stop();
    expect(grip.isSwinging).toBe(false);
  });

  it('does not go on when the finger had already stopped', () => {
    const grip = start(-45, -40);
    swipe(grip, left, right);
    grip.letGo(20 * 16 + 400);
    expect(grip.isSwinging).toBe(false);
  });

  it('comes closer to what is under the mouse until it is near, and there it stays', () => {
    const grip = start(-20, 10, { distance: 60 });
    const turnWheel = (turns: number, from: number) => {
      for (let turn = 0; turn < turns; turn++) grip.comeCloser(right, 0.93, from + turn * 30);
    };
    turnWheel(100, 0);
    const { distance, elevation, x, z } = grip.goal;
    expect(distance).toBeLessThan(6);
    turnWheel(100, 3000);
    expect(grip.goal.elevation).toBeCloseTo(elevation, 2);
    expect(Math.hypot(grip.goal.x - x, grip.goal.z - z)).toBeLessThan(0.5);
  });

  it('turns around what is in the middle of the screen, and that does not move', () => {
    const grip = start(-45, -40, { distance: 20 });
    grip.slide(0.2, 0.2);
    grip.turn(0.01, 0);
    const { x, z } = grip.goal;
    for (let step = 0; step < 50; step++) grip.turn(0.05, 0);
    expect(grip.goal.x).toBeCloseTo(x, 6);
    expect(grip.goal.z).toBeCloseTo(z, 6);
  });
});
