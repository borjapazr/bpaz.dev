import { describe, expect, it } from 'vitest';

import { cameraPosition } from '../camera.ts';
import { rideShot } from './ride-shots.ts';
import {
  bikeAt,
  cowsOnTheRoad,
  farewell,
  goodbye,
  guestAt,
  lines,
  marks,
  parkedBikes,
  pickUpAt,
  riderAt,
  rideTakesAll,
  secondOf,
  setsOff,
} from './ride.ts';

const frames = Array.from({ length: Math.ceil(rideTakesAll * 30) }, (_, frame) => frame / 30);
const four = [...parkedBikes.keys()];

describe('the ride of the four bikes (LIF-06)', () => {
  it('begins and ends where each one was lying, with nobody on them', () => {
    for (const [index, home] of parkedBikes.entries()) {
      for (const seconds of [0, rideTakesAll]) {
        const pose = bikeAt(seconds, index);
        expect(Math.hypot(pose.x - home.x, pose.z - home.z)).toBeLessThan(0.05);
        expect(pose.stands).toBeCloseTo(0);
        expect(riderAt(seconds, index)).toBeNull();
      }
    }
  });

  it.each(four)('never jumps from one place to another: bike %i', (index) => {
    const poses = frames.map((seconds) => bikeAt(seconds, index));
    const steps = poses.slice(1).map((pose, at) => {
      const { x, y, z } = poses[at] ?? pose;
      return Math.hypot(pose.x - x, pose.y - y, pose.z - z);
    });
    expect(Math.max(...steps)).toBeLessThan(0.5);
  });

  it('goes round the lighthouse and never through it', () => {
    const all = frames.map((seconds) => bikeAt(seconds, 0));
    expect(Math.max(...all.map(({ y }) => y))).toBeGreaterThan(14);
    expect(Math.min(...all.map(({ x, z }) => Math.hypot(x + 57, z - 11)))).toBeGreaterThan(6);
  });

  it('keeps the four apart', () => {
    const gaps = frames.flatMap((seconds) => {
      const now = four.map((index) => bikeAt(seconds, index));
      return now.flatMap((one, index) =>
        now.slice(index + 1).map((two) => Math.hypot(one.x - two.x, one.y - two.y, one.z - two.z)),
      );
    });
    expect(Math.min(...gaps)).toBeGreaterThan(0.8);
  });

  it('gets on before it leaves, and gets off when it has come back', () => {
    for (const index of four) {
      expect(riderAt(setsOff, index)?.mounted).toBeCloseTo(1);
      expect(riderAt(farewell, index)?.mounted).toBeCloseTo(1);
      expect(riderAt(farewell + 2, index)?.mounted).toBeCloseTo(0);
    }
  });

  it('flies over the cows, that are in the middle of the road', () => {
    const seconds = secondOf(marks.overCows);
    expect(cowsOnTheRoad(seconds)).toBeCloseTo(1);
    for (const index of four) {
      const there = frames
        .map((second) => bikeAt(second, index))
        .filter(({ x, z }) => Math.hypot(x + 13.9, z - 4.6) < 1.4);
      expect(Math.min(...there.map(({ y }) => y))).toBeGreaterThan(4.9);
    }
    expect(cowsOnTheRoad(rideTakesAll)).toBeCloseTo(0);
  });

  it('takes home who was in the basket, when the saucer is there', () => {
    expect(guestAt(1).is).toBe('covered');
    expect(guestAt(secondOf(marks.moon)).is).toBe('looking');
    const rising = guestAt(farewell + 3);
    expect(rising.is).toBe('rising');
    expect(rising.rises).toBeGreaterThan(0.1);
    expect(pickUpAt(farewell + 3)?.beam).toBeCloseTo(1);
    expect(guestAt(farewell + goodbye.out).is).toBe('gone');
    expect(pickUpAt(rideTakesAll)).toBeNull();
  });

  it('says each thing at its time', () => {
    expect([...lines].toSorted((one, other) => one - other)).toEqual([...lines]);
    expect(lines.at(-1)).toBeLessThan(rideTakesAll - 2);
  });

  it.each([true, false])('is filmed from the first second to the last: tall %s', (isTall) => {
    const moon = { x: 0.45, y: 0.05, z: -0.89 };
    for (const seconds of frames) {
      const shot = rideShot(seconds, { isTall, moon });
      const eye = shot ? cameraPosition(shot.view) : null;
      expect(eye?.y ?? 0).toBeGreaterThan(3);
    }
    expect(rideShot(rideTakesAll + 1, { isTall, moon })).toBeNull();
  });
});
