import { describe, expect, it } from 'vitest';

import { beamTouches, poolEdge } from './light.ts';

const light = { source: { x: 0, y: 0 }, pool: { x: 500, y: 0 }, radius: 100 };

describe('the light of the lighthouse', () => {
  it('touches the pool without crossing it', () => {
    const touches = beamTouches(light);
    for (const point of touches ?? []) {
      expect(Math.hypot(point.x - light.pool.x, point.y - light.pool.y)).toBeCloseTo(light.radius);
    }
    expect(touches).toHaveLength(2);
  });

  it('has no beam when the pool covers the lantern', () => {
    expect(beamTouches({ ...light, pool: { x: 50, y: 0 } })).toBeNull();
  });

  it('keeps the edge of the pool close to its radius', () => {
    for (const point of poolEdge(light, 3)) {
      const distance = Math.hypot(point.x - light.pool.x, point.y - light.pool.y);
      expect(Math.abs(distance - light.radius)).toBeLessThan(10);
    }
  });
});
