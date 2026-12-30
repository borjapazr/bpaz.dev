import { describe, expect, it } from 'vitest';

import { cornerOf, drawCircle, edgeOf, middleOf, turningCircles } from './turning-circle.ts';

describe.each(turningCircles.map((circle, index) => ({ circle, index })))(
  'the end of street $index (WLD-03)',
  ({ circle }) => {
    const middle = middleOf(circle);

    it('opens after the last row of the street, and before the circle', () => {
      for (const side of [-1, 1] as const) {
        const { onStreet, onCircle, round } = cornerOf(circle, side);
        expect(onStreet.along).toBeGreaterThanOrEqual(0);
        expect(
          Math.hypot(onCircle.along - middle.along, onCircle.right - middle.right),
        ).toBeCloseTo(circle.radius);
        expect(Math.hypot(onCircle.along - round.along, onCircle.right - round.right)).toBeCloseTo(
          circle.corner,
        );
      }
    });

    it('goes from the street to the circle without a corner', () => {
      for (const side of [-1, 1] as const) {
        const edge = edgeOf(circle, side);
        const ways = edge.slice(1).map((spot, index) => {
          const before = edge[index] ?? spot;
          return Math.atan2(spot.right - before.right, spot.along - before.along);
        });
        // It leaves as the street goes, and turns little by little
        expect(Math.abs(ways[1] ?? 0)).toBeLessThan(0.2);
        for (const [index, way] of ways.entries()) {
          if (index < 2) continue;
          const turned = way - (ways[index - 1] ?? way);
          expect(Math.abs(Math.atan2(Math.sin(turned), Math.cos(turned)))).toBeLessThan(0.3);
        }
      }
    });

    it('has every face looking up, and nothing out of its place', () => {
      const { positions, order, roads } = drawCircle(circle);
      expect(roads.length / 4).toBe(positions.length / 3);
      const at = (corner: number) => {
        const index = (order[corner] ?? 0) * 3;
        return [
          positions[index] ?? 0,
          positions[index + 1] ?? 0,
          positions[index + 2] ?? 0,
        ] as const;
      };
      for (let face = 0; face < order.length; face += 3) {
        const [a, b, c] = [at(face), at(face + 1), at(face + 2)];
        const up = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
        expect(up).toBeGreaterThan(-1e-6);
        for (const [x, y, z] of [a, b, c]) {
          const away = Math.hypot(x - circle.at[0], z - circle.at[2]);
          expect(away).toBeLessThan(Math.hypot(middle.along, middle.right) + 1.1);
          expect(y).toBeLessThan(Math.max(circle.at[1], circle.from[1]) + 0.03);
        }
      }
    });
  },
);
