import { turnTowards } from '../camera.ts';
import type { OnRoute, Route } from './route.ts';

/** Metres between two samples of the way. */
const each = 0.5;

/** The value at a place of a list. Before its start and after its end it goes on as it was going. */
function valueAt(values: readonly number[], index: number): number {
  const last = values.length - 1;
  const [start, end] = [values[0] ?? 0, values[last] ?? 0];
  if (index < 0) return 2 * start - (values[-index] ?? start);
  if (index > last) return 2 * end - (values[2 * last - index] ?? end);
  return values[index] ?? 0;
}

/** Each one becomes the average of what is around it, and what is near counts more. */
function soften(values: readonly number[], reach: number): number[] {
  const steps = Math.ceil((reach * 2.5) / each);
  const weights = Array.from({ length: steps * 2 + 1 }, (_, step) =>
    Math.exp(-((((step - steps) * each) / reach) ** 2) / 2),
  );
  const whole = weights.reduce((sum, weight) => sum + weight, 0);
  return values.map(
    (_, index) =>
      weights.reduce(
        (sum, weight, step) => sum + weight * valueAt(values, index + step - steps),
        0,
      ) / whole,
  );
}

/** Between samples, with no corner where one ends and the next one begins: not even in how fast it changes. */
function between(values: readonly number[], along: number): number {
  const index = Math.floor(along + 0.5);
  const t = along - index + 0.5;
  return (
    0.5 * (1 - t) ** 2 * valueAt(values, index - 1) +
    (0.75 - (t - 0.5) ** 2) * valueAt(values, index) +
    0.5 * t ** 2 * valueAt(values, index + 1)
  );
}

/**
 * An open way with its corners rounded. A car can go from one point to the next one, but a camera that follows
 * it copies every corner, and the whole screen shakes. Its turn never goes round: it can be more than half a circle.
 */
export function softRoute(way: Route, reach: number): Route {
  const count = Math.max(2, Math.round(way.length / each) + 1);
  const step = way.length / (count - 1);
  let turn = way.at(0).turn;
  const places = Array.from({ length: count }, (_, index): OnRoute => {
    const here = way.at(index * step);
    turn += turnTowards(turn, here.turn);
    return { ...here, turn };
  });
  const soft = (name: keyof OnRoute) =>
    soften(
      places.map((place) => place[name]),
      reach,
    );
  const [x, y, z, turns, climbs] = [soft('x'), soft('y'), soft('z'), soft('turn'), soft('climb')];
  const alongAt = (metres: number) => Math.min(way.length, Math.max(0, metres)) / step;
  const placeAt = (along: number) => ({
    x: between(x, along),
    y: between(y, along),
    z: between(z, along),
  });
  return {
    length: way.length,
    place: (metres) => placeAt(alongAt(metres)),
    at(metres) {
      const along = alongAt(metres);
      return {
        ...placeAt(along),
        turn: between(turns, along),
        climb: between(climbs, along),
      };
    },
  };
}
