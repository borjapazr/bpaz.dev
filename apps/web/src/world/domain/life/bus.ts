/** The bus of the line that joins the places of a career. It stops, and people have time to get on. */
export interface Bus {
  readonly metres: number;
  ride(elapsed: number): void;
}

const cruise = 2.6;
const rest = 4.5;
/** From here on it brakes, and as gently it leaves. */
const braking = 5;

export function createBus(length: number, stops: readonly number[]): Bus {
  let metres = 2;
  let speed = 0;
  let waiting = 0;
  let last: number | null = null;
  const ahead = (stop: number) => (((stop - metres) % length) + length) % length;

  return {
    get metres() {
      return metres;
    },
    ride(elapsed) {
      if (waiting > 0) {
        waiting -= elapsed;
        return;
      }
      const next = stops.filter((stop) => stop !== last).toSorted((a, b) => ahead(a) - ahead(b))[0];
      const left = next === undefined ? Number.POSITIVE_INFINITY : ahead(next);
      const wanted = left < braking ? Math.max(0.25, cruise * Math.sqrt(left / braking)) : cruise;
      speed += (wanted - speed) * (1 - Math.exp(-elapsed * 2.2));
      const step = speed * elapsed;
      if (next !== undefined && left <= step + 0.04) {
        metres = next;
        last = next;
        speed = 0;
        waiting = rest;
      } else metres = (metres + step) % length;
    },
  };
}
