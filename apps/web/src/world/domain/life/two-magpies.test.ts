import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import { cameraPosition } from '../camera.ts';
import { behind, inFront, seated } from './riding.ts';
import {
  beats,
  magpieAt,
  meets,
  motoAt,
  saysAt,
  tripOn,
  twoMagpiesShot,
  wayToTheSea,
} from './two-magpies.ts';

const points = z.array(z.number());
const { bus, cars } = z
  .object({ bus: z.object({ points }), cars: z.array(z.object({ points })) })
  .parse(
    JSON.parse(
      readFileSync(new URL('../../../../public/world/routes.json', import.meta.url), 'utf8'),
    ),
  );
const trip = tripOn(wayToTheSea(bus.points, cars[2]?.points ?? []));
const frames = Array.from({ length: Math.floor(trip.takes * 20) }, (_, frame) => frame / 20);

describe('two magpies (LIF-06)', () => {
  it('takes her to him, and there she is not a magpie any more', () => {
    const last = magpieAt(beats.lands);
    expect(Math.hypot((last?.x ?? 0) - meets.x, (last?.z ?? 0) - meets.z)).toBeLessThan(0.1);
    expect(magpieAt(beats.isHer + 0.1)).toBeNull();
  });

  it('goes along the road, and only the film has a jump', () => {
    const steps = frames.slice(1).map((seconds) => {
      const [now, before] = [motoAt(trip, seconds), motoAt(trip, seconds - 0.05)];
      return Math.hypot(now.x - before.x, now.z - before.z);
    });
    expect(steps.filter((step) => step > 0.8).length).toBeLessThan(2);
    expect(motoAt(trip, trip.takes).speed).toBeCloseTo(0);
  });

  it('is filmed to the end, and everything is said', () => {
    for (const seconds of frames) {
      const shot = twoMagpiesShot(trip, seconds, false);
      const eye = shot ? cameraPosition(shot.view) : null;
      expect(eye?.y ?? 0).toBeGreaterThan(1.8);
    }
    expect(saysAt(trip).at(-1)).toBeLessThan(trip.takes - 4);
  });

  it('never bends anybody the wrong way', () => {
    for (const seat of [inFront, behind]) {
      const { left, legs = [] } = seated(seat);
      expect([...left, ...legs].every(Number.isFinite)).toBe(true);
      expect(legs[1]).toBeGreaterThan(0);
    }
  });
});
