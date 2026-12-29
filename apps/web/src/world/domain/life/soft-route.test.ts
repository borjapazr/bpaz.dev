import { describe, expect, it } from 'vitest';

import { createRoute } from './route.ts';
import { softRoute } from './soft-route.ts';

/** Ten metres to the east and ten to the north, with one corner. */
const corner = createRoute([0, 100, 0, 1000, 100, 0, 1000, 300, -1000], false);
const soft = softRoute(corner, 1);

describe('a way without corners (LIF-16)', () => {
  it('begins and ends where the other one does', () => {
    for (const metres of [0, corner.length]) {
      const [one, other] = [soft.at(metres), corner.at(metres)];
      expect(Math.hypot(one.x - other.x, one.y - other.y, one.z - other.z)).toBeLessThan(0.01);
    }
  });

  it('turns little by little where the other one turns at once', () => {
    const turns = Array.from(
      { length: 201 },
      (_, step) => soft.at((step / 200) * soft.length).turn,
    );
    const steps = turns.slice(1).map((turn, index) => turn - (turns[index] ?? 0));
    expect(Math.max(...steps.map(Math.abs))).toBeLessThan(0.08);
    // And how fast it turns does not change at once either: this is what the eye calls a shake
    const changes = steps.slice(1).map((step, index) => Math.abs(step - (steps[index] ?? 0)));
    expect(Math.max(...changes)).toBeLessThan(0.008);
  });

  it('goes on turning after half a circle, instead of coming back from the other side', () => {
    const circle = createRoute(
      Array.from({ length: 60 }, (_, index) => {
        const angle = (index / 40) * Math.PI * 2;
        return [Math.cos(angle) * 800, 0, Math.sin(angle) * 800];
      }).flat(),
      false,
    );
    const round = softRoute(circle, 0.8);
    const [first, last] = [round.at(1).turn, round.at(round.length - 1).turn];
    expect(Math.abs(last - first)).toBeGreaterThan(Math.PI * 2);
  });
});
