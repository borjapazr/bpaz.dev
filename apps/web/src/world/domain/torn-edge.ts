interface Tear {
  /** How many points along the top and the bottom, and along each side. */
  readonly across: number;
  readonly down: number;
  /** How deep the deepest bites go, in pixels. */
  readonly bite: number;
  /** How far inside all of it is, in pixels: for a paler paper over a darker one. */
  readonly inset?: number;
}

/** The same numbers every time for the same seed: the server and the browser have to tear alike. */
function chances(seed: number): () => number {
  let state = seed * 2654435761;
  return () => {
    state = Math.imul(state ^ (state >>> 15), 2246822519) + 0x9e3779b9;
    return ((state ^ (state >>> 13)) >>> 0) / 4294967296;
  };
}

/** Along one side: slow waves, small teeth over them and, now and then, a bite. */
function side(count: number, bite: number, chance: () => number): number[] {
  const [slow, slower] = [chance() * 9, chance() * 9];
  let left = 0;
  return Array.from({ length: count }, (_, index) => {
    if (left < 0.05 && chance() > 0.94) left = 0.5 + chance() * 0.5;
    else left *= 0.42;
    const wave =
      0.14 + 0.1 * Math.sin(index * 0.31 + slow) + 0.08 * Math.sin(index * 0.83 + slower);
    return Math.max(0, bite * (wave + chance() * 0.2 + left * 0.6));
  });
}

const along = (index: number, count: number) => `${((index / count) * 100).toFixed(2)}%`;

/** The outline of a paper that nobody has cut straight, as a `polygon()` of any size. */
export function tornEdge(seed: number, { across, down, bite, inset = 0 }: Tear): string {
  const chance = chances(seed);
  const round = (value: number) => Number((value + inset).toFixed(1));
  const near = (depth: number) => `${round(depth)}px`;
  const far = (depth: number) => `calc(100% - ${round(depth)}px)`;
  const [top, right, bottom, left] = [across, down, across, down].map((count) =>
    side(count, bite, chance).map((depth, index) => ({ depth, at: along(index + 0.5, count) })),
  );
  return `polygon(${[
    ...(top ?? []).map(({ depth, at }) => `${at} ${near(depth)}`),
    ...(right ?? []).map(({ depth, at }) => `${far(depth)} ${at}`),
    ...(bottom ?? []).toReversed().map(({ depth, at }) => `${at} ${far(depth)}`),
    ...(left ?? []).toReversed().map(({ depth, at }) => `${near(depth)} ${at}`),
  ].join(', ')})`;
}
