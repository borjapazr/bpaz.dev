import { builtIds } from '@bpaz/contracts';
import { overview } from '@bpaz/map-data';
import { describe, expect, it, test } from 'vitest';

import { layers } from '../../layers.ts';
import { cameraPosition } from '../camera.ts';
import { posesAt } from './builder-paths.ts';
import { builders } from './builders.ts';
import { lettersAt } from './flying-letters.ts';
import { pieces } from './pieces.ts';
import {
  offTheSheet,
  sheetView,
  viewDuring,
  windowOfCamera,
  windowOfSheet,
} from './sheet-camera.ts';
import { createTimeMap, landingAt } from './time-map.ts';
import {
  createClock,
  ease,
  landingSeconds,
  lightArrives,
  lightReach,
  moments,
} from './timeline.ts';

const everywhere = () => true;

describe('the clock of the entrance (TRN-04)', () => {
  it('gets to the end when everything is there', () => {
    const clock = createClock(everywhere);
    let seconds = 0;
    while (clock.now < moments.end && seconds < 20) {
      clock.advance(1 / 60);
      seconds += 1 / 60;
    }
    expect(seconds).toBeCloseTo(moments.end - moments.start, 0);
  });

  it('waits for what has not arrived, and never brings down a piece that is not here', () => {
    const arrived = new Set(layers.map(({ file }) => file));
    arrived.delete('santiago');
    const clock = createClock((layer) => arrived.has(layer));
    for (let frame = 0; frame < 600; frame++) clock.advance(1 / 60);
    const cathedral = pieces.find(({ id }) => id === 'cathedral');
    expect(clock.now).toBeLessThanOrEqual((cathedral?.lands ?? 0) - landingSeconds);
    arrived.add('santiago');
    for (let frame = 0; frame < 120; frame++) clock.advance(1 / 60);
    expect(clock.now).toBeGreaterThan(cathedral?.lands ?? 99);
  });

  it('can be skipped at any time, also when something is missing', () => {
    const clock = createClock(() => false);
    clock.hurry();
    for (let frame = 0; frame < 110; frame++) clock.advance(1 / 60);
    expect(clock.now).toBeGreaterThan(moments.end);
  });

  it('starts and stops softly', () => {
    expect([ease(0), ease(0.5), ease(1)]).toEqual([0, 0.5, 1]);
    expect(ease(0.02)).toBeLessThan(0.001);
  });

  it('knows how far the light has got, in both directions', () => {
    expect(lightReach(moments.ignite - 0.01)).toBe(0);
    for (const metres of [10, 80, 300]) {
      expect(lightReach(lightArrives(metres))).toBeCloseTo(metres);
    }
  });
});

describe('what is built', () => {
  it('has every piece once, brought by somebody, from a layer that exists', () => {
    expect(new Set(pieces.map(({ id }) => id))).toEqual(new Set(builtIds));
    expect(pieces.every(({ builder }) => builder in builders)).toBe(true);
    const files = new Set(layers.map(({ file }) => file));
    expect(pieces.filter(({ layer }) => !files.has(layer))).toEqual([]);
  });

  const map = createTimeMap();

  it('brings a building down in one piece', () => {
    const tower = pieces.find(({ id }) => id === 'tower');
    const [x = 0, , z = 0] = tower?.at ?? [];
    const corners = [
      [x - 3, z - 3],
      [x + 3, z + 3],
    ] as const;
    expect(corners.map(([east, south]) => landingAt(map, east, south).lands)).toEqual([3.4, 3.4]);
  });

  it('leaves nothing in the air at the end', () => {
    const lates = Array.from({ length: 160 }, (_, east) =>
      Array.from({ length: 210 }, (__, south) => landingAt(map, east - 62, south - 110).lands),
    ).flat();
    expect(Math.max(...lates)).toBeLessThan(moments.end);
  });
});

describe('the camera of the entrance', () => {
  const screen = { width: 1440, height: 860 };

  it('puts the map exactly on its drawing', () => {
    const placement = { scale: 0.8, x: -130, y: 30 };
    const { left, right, top, bottom } = windowOfSheet(placement, screen);
    // The lamp of the lighthouse, as the camera of the drawing sees it
    const eye = cameraPosition(sheetView);
    const [dx, dy, dz] = [-54.6 - eye.x, 11.48 - eye.y, 8.9 - eye.z];
    const [cosA, sinA] = [Math.cos(sheetView.azimuth), Math.sin(sheetView.azimuth)];
    const [cosE, sinE] = [Math.cos(sheetView.elevation), Math.sin(sheetView.elevation)];
    const sideways = dx * cosA - dz * sinA;
    const back = dx * sinA + dz * cosA;
    const depth = -(back * cosE + dy * sinE);
    const upwards = dy * cosE - back * sinE;
    const x = ((sideways / depth - left) / (right - left)) * screen.width;
    const y = ((top - upwards / depth) / (top - bottom)) * screen.height;
    expect(x).toBeCloseTo(placement.x + 837 * placement.scale, -0.5);
    expect(y).toBeCloseTo(placement.y + 496 * placement.scale, -0.5);
  });

  it('leaves the sheet without a jump and ends in the general view', () => {
    expect(offTheSheet(moments.leavesTheSheet)).toBe(0);
    expect(viewDuring(0, overview.wide, false)).toMatchObject({ x: sheetView.x, azimuth: -0.62 });
    const { distance, ...goal } = overview.wide;
    const end = viewDuring(moments.end, overview.wide, false);
    expect(end).toMatchObject(goal);
    expect(end.distance).toBeCloseTo(distance);
    const steps = Array.from({ length: 600 }, (_, frame) => {
      const [one, other] = [frame / 65, (frame + 1) / 65].map((clock) =>
        cameraPosition(viewDuring(clock, overview.wide, false)),
      );
      return one && other
        ? Math.hypot(one.x - other.x, one.y - other.y, one.z - other.z)
        : Number.NaN;
    });
    expect(Math.max(...steps)).toBeLessThan(3.5);
  });

  it('gives an ordinary camera the room that the card leaves', () => {
    const { left, right } = windowOfCamera(30, screen, { x: 200, y: 0 });
    expect(right).toBeGreaterThan(-left);
  });
});

const project = (x: number, y: number, z: number) => ({ x: x * 4 + 700, y: 400 - y * 4 + z });

describe('the five of them', () => {
  const lantern = { x: -54.6, y: 11.48, z: 8.9 };
  const entries = builders.map(() => ({ x: 0, y: 0 }));

  it('are always building something, and frame it before it lands', () => {
    const poses = posesAt(1.9, project, lantern, entries);
    expect(poses).toHaveLength(builders.length);
    expect(poses.map(({ builds }) => builds)).toContain('inditex');
    expect(poses.some(({ frame }) => frame !== null)).toBe(true);
  });

  it('meet at the lamp of the lighthouse and melt into it', () => {
    const light = project(lantern.x, lantern.y, lantern.z);
    for (const { x, y, opacity } of posesAt(moments.ignite + 0.1, project, lantern, entries)) {
      expect(Math.hypot(x - light.x, y - light.y)).toBeLessThan(1);
      expect(opacity).toBe(0);
    }
  });

  test('the letters leave from where they were, and are gone when the stone ones land', () => {
    const rooms = Array.from({ length: 8 }, (_, index) => ({
      x: index * 60,
      y: 100,
      width: 50,
      height: 90,
    }));
    for (const letter of lettersAt(moments.start, project, rooms)) {
      expect(letter).toMatchObject({ scale: 1, turn: 0, opacity: 1 });
      expect(Math.hypot(letter.x, letter.y)).toBe(0);
    }
    expect(lettersAt(1.5, project, rooms).every(({ opacity }) => opacity === 0)).toBe(true);
  });
});
