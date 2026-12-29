import { placesOnMap } from '@bpaz/map-data';
import { describe, expect, it } from 'vitest';

import { cameraPosition } from '../camera.ts';
import {
  arrivedBetween,
  attentionFrom,
  columns,
  lamps,
  packetOn,
  rackPlace,
  rows,
} from './rack.ts';

const everyRow = Array.from({ length: rows }, (_, row) => row);

describe('the rack of the hórreo (LIF-17)', () => {
  it('has its lamps in front of the boards, on both sides', () => {
    expect(lamps).toHaveLength(rows * columns);
    const { x, z } = placesOnMap.horreo.wide;
    for (const lamp of lamps) {
      expect(Math.hypot(lamp.x - x, lamp.z - z)).toBeLessThan(2);
      expect(lamp.y).toBeGreaterThan(5.6);
      expect(lamp.y).toBeLessThan(6.35);
      // Each one looks away from the middle
      const out =
        (lamp.x - rackPlace.x) * lamp.outwards.x + (lamp.z - rackPlace.z) * lamp.outwards.z;
      expect(out).toBeCloseTo(0.535, 3);
    }
  });

  it('carries each packet from one end to the other, always in the same way', () => {
    const steps = everyRow.flatMap((row) =>
      Array.from({ length: 60 * 60 }, (_, frame) =>
        [frame / 60, (frame + 1) / 60].map((seconds) => packetOn(row, seconds, 1)),
      ).flatMap(([before, after]) => {
        const isSame =
          before &&
          after &&
          before.way === after.way &&
          before.ink === after.ink &&
          before.long === after.long;
        // Another one that is just the same may come out after it, from the beginning
        const step = isSame ? (after.head - before.head) * before.way : 0;
        return step < -columns / 2 ? [] : [step];
      }),
    );
    expect(Math.min(...steps)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...steps)).toBeLessThan(1.5);
  });

  it('says that one has arrived once, and when it has', () => {
    const step = 1 / 60;
    let bips = 0;
    for (let seconds = 0; seconds < 120; seconds += step) {
      for (const row of arrivedBetween(seconds, seconds + step, 1)) {
        bips += 1;
        const before = packetOn(row, seconds - 0.05, 1);
        expect(before).not.toBeNull();
        const { head = 0, way = 1 } = before ?? {};
        expect(way === 1 ? columns - head : head).toBeLessThan(3);
      }
    }
    // As a machine that is busy, and not as an alarm
    expect(bips / 120).toBeGreaterThan(1.5);
    expect(bips / 120).toBeLessThan(5);
  });

  it('is busier when somebody comes to see it', () => {
    const [alone, seen] = [0, 1].map(
      (attention) =>
        Array.from({ length: 2000 }, (_, index) =>
          packetOn(index % rows, index * 0.11, attention),
        ).filter(Boolean).length,
    );
    expect(seen ?? 0).toBeGreaterThan((alone ?? 0) * 1.4);
    for (const view of [placesOnMap.horreo.wide, placesOnMap.horreo.tall]) {
      expect(attentionFrom(cameraPosition(view))).toBe(1);
    }
    expect(attentionFrom(cameraPosition(placesOnMap.frades.wide))).toBeLessThan(0.05);
  });
});
