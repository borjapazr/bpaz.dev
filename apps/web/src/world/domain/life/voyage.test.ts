import { circuits, offshore } from '@bpaz/map-data';
import { describe, expect, it } from 'vitest';

import { createVoyage, roundOf, wayOf } from './voyage.ts';

const everyWay = [
  ...circuits.map((circuit) => ({ way: wayOf(circuit), speed: circuit.speed })),
  ...offshore.flatMap((one) => {
    const way = roundOf(one);
    return way && one.sails ? [{ way, speed: one.sails.speed }] : [];
  }),
];
const seconds = (takes: number) => Array.from({ length: Math.ceil(takes * 4) }, (_, at) => at / 4);

describe('a boat on its way (LIF-21)', () => {
  it('never comes out of nothing and never goes away: it is where it was a moment before', () => {
    for (const { way, speed } of everyWay) {
      const voyage = createVoyage(way, speed);
      for (const second of [...seconds(voyage.takes), voyage.takes - 0.01]) {
        const [now, next] = [voyage.at(second), voyage.at(second + 0.25)];
        const went = Math.hypot(next.x - now.x, next.z - now.z);
        expect(went).toBeLessThan(speed * 0.25 * 1.1);
        expect(went).toBeGreaterThan(speed * 0.25 * 0.4);
        // And a boat does not turn round on the spot
        const turned = Math.atan2(Math.sin(next.turn - now.turn), Math.cos(next.turn - now.turn));
        expect(Math.abs(turned)).toBeLessThan(0.45);
      }
    }
  });

  it('slows down where it turns, and leans', () => {
    const [round] = circuits;
    if (!round) throw new Error('There is somebody at sea');
    const voyage = createVoyage(wayOf(round), round.speed);
    const all = seconds(voyage.takes).map((second) => voyage.at(second));
    expect(Math.max(...all.map(({ pace }) => pace))).toBeGreaterThan(0.95);
    expect(Math.min(...all.map(({ pace }) => pace))).toBeLessThan(0.85);
    expect(Math.max(...all.map(({ heel }) => Math.abs(heel)))).toBeGreaterThan(0.01);
    expect(Math.max(...all.map(({ heel }) => Math.abs(heel)))).toBeLessThanOrEqual(0.05);
  });

  it('begins where the drawing of the website has it', () => {
    for (const one of offshore) {
      const way = roundOf(one);
      if (!way || !one.sails) continue;
      const { x, z, turn } = createVoyage(way, one.sails.speed).at(0);
      expect(Math.hypot(x - one.x, z - one.z)).toBeLessThan(0.05);
      expect(Math.abs(Math.sin(turn - one.turn))).toBeLessThan(0.12);
      expect(Math.cos(turn - one.turn)).toBeGreaterThan(0.9);
    }
  });
});
