import { describe, expect, it } from 'vitest';

import {
  bike,
  bikeSize,
  crankAt,
  cyclingAt,
  riderSize,
  runningAt,
  saddle,
  wavingAt,
} from './cycling.ts';
import { body, handOf } from './pose.ts';

const turns = Array.from({ length: 24 }, (_, step) => (step / 24) * Math.PI * 2);
/** On a bike that looks to the south: ahead is to the south, and up is up. */
const seat = { x: 0, y: saddle.y * bikeSize - body.hip * riderSize, z: saddle.x * bikeSize };

describe('who rides a bike', () => {
  it.each(turns)('has both hands on the handlebar, whatever the legs do: %f', (crank) => {
    const pose = cyclingAt(crank);
    for (const side of ['left', 'right'] as const) {
      const hand = handOf({ ...seat, up: 0, turn: 0, pose, stride: 0, effort: 0 }, side, riderSize);
      expect(Math.hypot(hand.y - 0.79 * bikeSize, hand.z - 0.22 * bikeSize)).toBeLessThan(0.05);
    }
  });

  it('has each foot on its pedal, all the way round', () => {
    for (const crank of turns) {
      const [leftHip = 0, leftKnee = 0] = cyclingAt(crank).legs ?? [];
      const thigh = body.hip - body.knee;
      const ahead = Math.sin(leftHip) * thigh + Math.sin(leftHip - leftKnee) * body.knee;
      const down = Math.cos(leftHip) * thigh + Math.cos(leftHip - leftKnee) * body.knee;
      const foot = {
        x: saddle.x * bikeSize + ahead * riderSize,
        y: saddle.y * bikeSize - down * riderSize,
      };
      const angle = crank + Math.PI;
      const pedal = {
        x: (bike.crank.x + Math.cos(angle) * bike.pedal) * bikeSize,
        y: (bike.crank.y + Math.sin(angle) * bike.pedal) * bikeSize,
      };
      expect(Math.hypot(foot.x - pedal.x, foot.y - pedal.y)).toBeLessThan(0.04);
      expect(leftKnee).toBeGreaterThan(0);
    }
  });

  it('never has a number that is not one', () => {
    const poses = turns.flatMap((turn) => [
      cyclingAt(crankAt(turn * 9, 2)),
      runningAt(turn),
      wavingAt(turn, 1, 1),
    ]);
    for (const { left, right, legs = [0], lean, pitch } of poses) {
      expect([...left, ...right, ...legs, lean, pitch].every(Number.isFinite)).toBe(true);
    }
  });
});
