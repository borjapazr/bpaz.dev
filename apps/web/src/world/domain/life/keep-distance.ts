/** A car on the map: where it is and where it looks. */
export interface OnTheRoad {
  readonly x: number;
  readonly z: number;
  readonly turn: number;
}

/** From here on somebody brakes, and here nobody goes on. In metres between two cars. */
const sees = 2;
const stops = 1.15;
/** Half of a lane: who comes the other way is not in the way. */
const lane = 0.42;

/** Room for somebody on their feet, or lying on the road, and from how near nobody goes on. */
const body = { aside: 0.6, stops: 0.75 } as const;

/**
 * How much of its speed each car can use, from 0 to 1, looking at who is in front. Routes cross and
 * share roads, so the one in front can be from any of them. And it may be somebody without a car.
 */
export function speedsOf(
  cars: readonly OnTheRoad[],
  people: readonly Pick<OnTheRoad, 'x' | 'z'>[] = [],
): number[] {
  return cars.map((car, index) => {
    const [cos, sin] = [Math.cos(car.turn), -Math.sin(car.turn)];
    let speed = 1;
    for (const [other, { x, z, turn }] of cars.entries()) {
      if (other === index) continue;
      const [dx, dz] = [x - car.x, z - car.z];
      const ahead = dx * cos + dz * sin;
      const aside = Math.abs(dz * cos - dx * sin);
      if (ahead < -0.2 || ahead > sees || aside > lane) continue;
      // Who comes in front is on its own lane. And if two are on the same spot, one goes first
      if (Math.cos(turn - car.turn) < 0.2) continue;
      if (Math.abs(ahead) < 0.2 && other > index) continue;
      speed = Math.min(speed, Math.max(0, (ahead - stops) / (sees - stops)));
    }
    for (const { x, z } of people) {
      const [dx, dz] = [x - car.x, z - car.z];
      const ahead = dx * cos + dz * sin;
      if (ahead < 0 || ahead > sees || Math.abs(dz * cos - dx * sin) > body.aside) continue;
      speed = Math.min(speed, Math.max(0, (ahead - body.stops) / (sees - body.stops)));
    }
    return speed;
  });
}
