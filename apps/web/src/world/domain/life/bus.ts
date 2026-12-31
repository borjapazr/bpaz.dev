/** The bus of the line that joins the places of a career. It stops, and people have time to get on. */
export interface Bus {
  readonly metres: number;
  /** It goes on, as fast and as far as the road lets it. Gives back how fast it is going. */
  ride(elapsed: number, road?: { readonly speed: number; readonly metres: number }): number;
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
    ride(elapsed, road = { speed: Infinity, metres: Infinity }) {
      if (waiting > 0) {
        waiting -= elapsed;
        return 0;
      }
      const next = stops.filter((stop) => stop !== last).toSorted((a, b) => ahead(a) - ahead(b))[0];
      const left = next === undefined ? Number.POSITIVE_INFINITY : ahead(next);
      const alone = left < braking ? Math.max(0.25, cruise * Math.sqrt(left / braking)) : cruise;
      const wanted = Math.min(alone, road.speed);
      speed += (wanted - speed) * (1 - Math.exp(-elapsed * (wanted < speed ? 12 : 2.2)));
      const step = Math.min(speed * elapsed, road.metres);
      if (next !== undefined && left <= step + 0.04) {
        metres = next;
        last = next;
        speed = 0;
        waiting = rest;
      } else metres = (metres + step) % length;
      return speed;
    },
  };
}
