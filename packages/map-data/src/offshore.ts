/** Something that works on the open sea and goes nowhere. */
export interface Offshore {
  readonly kind: 'trawler' | 'launch' | 'raft';
  readonly x: number;
  readonly z: number;
  /** 0 looks to the east. */
  readonly turn: number;
}

/**
 * Who is on the sea at the left of the country. They are there to be seen and nothing else: nobody can press them. The
 * drawing of the website has the same ones in the same places. They keep clear of the buoys, of the ways of the boats and
 * of whoever comes up from under the water: there is a test in `apps/web/src/world/domain/life/offshore.test.ts`.
 */
export const offshore: readonly Offshore[] = [
  { kind: 'trawler', x: -91, z: -26, turn: 2.3 },
  { kind: 'raft', x: -99, z: -5, turn: 0.5 },
  { kind: 'raft', x: -106.5, z: -4, turn: 0.62 },
  { kind: 'launch', x: -74, z: -92, turn: -0.6 },
  { kind: 'trawler', x: -104, z: -88, turn: -0.8 },
  { kind: 'raft', x: -112, z: -57, turn: 0.4 },
  { kind: 'raft', x: -105, z: -55, turn: 0.52 },
  { kind: 'launch', x: -118, z: -14, turn: 1.9 },
  { kind: 'trawler', x: -126, z: -30, turn: 2 },
  { kind: 'trawler', x: -133, z: -98, turn: 2.5 },
  { kind: 'raft', x: -138, z: -44, turn: 0.45 },
  { kind: 'launch', x: -138, z: -164, turn: -0.5 },
  { kind: 'launch', x: -152, z: -140, turn: 1.2 },
  { kind: 'trawler', x: -150, z: -62, turn: -0.7 },
  // To the north, which is what the general view has at its left
  { kind: 'trawler', x: -56, z: -122, turn: 2.6 },
  { kind: 'raft', x: -40, z: -138, turn: 0.35 },
  { kind: 'raft', x: -32, z: -143, turn: 0.45 },
  { kind: 'trawler', x: -12, z: -166, turn: -0.5 },
  { kind: 'launch', x: -44, z: -186, turn: 1 },
  { kind: 'trawler', x: -30, z: -238, turn: 2.2 },
  { kind: 'launch', x: 14, z: -214, turn: -0.3 },
  { kind: 'trawler', x: 46, z: -276, turn: 0.5 },
];
