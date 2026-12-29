/** A ship so far away that it hardly moves. It goes from one side of its horizon to the other, and comes back. */
interface Line {
  readonly from: number;
  readonly to: number;
  readonly z: number;
  readonly speed: number;
  /** Where it is when somebody arrives, in metres from the beginning. */
  readonly begins: number;
}

/** The cruise ship is what the general view has behind A Coruña, and the freighter what is seen from the lighthouse. */
export const ships = {
  cruise: { from: -240, to: 430, z: -430, speed: 1.7, begins: 352 },
  freighter: { from: -470, to: -110, z: -270, speed: 1.1, begins: 235 },
} as const satisfies Readonly<Record<string, Line>>;
export type ShipName = keyof typeof ships;

export interface Cruising {
  readonly x: number;
  readonly z: number;
  /** 0 looks to the east. */
  readonly turn: number;
}

export function shipAt(name: ShipName, seconds: number): Cruising {
  const { from, to, z, speed, begins }: Line = ships[name];
  const wide = to - from;
  const metres = (begins + seconds * speed) % (wide * 2);
  const isGoing = metres < wide;
  return {
    x: isGoing ? from + metres : to - (metres - wide),
    z,
    turn: isGoing ? 0 : Math.PI,
  };
}
