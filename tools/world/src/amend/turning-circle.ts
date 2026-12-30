import type { Document, Primitive } from '@gltf-transform/core';

/** What `road-material.ts` draws in each kind of road, and what is under who walks. */
const kinds = { street: 2, asphalt: 5, white: 6, givesWay: 7, setts: 9 } as const;
/** A street: half of its asphalt, and as far as its pavements get. */
const street = { asphalt: 0.6, pavement: 1.02 } as const;

/** Where a street ends and cars turn round. */
export interface TurningCircle {
  /** Its middle, on the asphalt. */
  readonly at: readonly [x: number, y: number, z: number];
  /** From there to the end of the asphalt, and to the stones round the island. */
  readonly radius: number;
  readonly island: number;
  /** How round the corners are where the street opens. */
  readonly corner: number;
  /** The middle of the last row of the street that stays, and where it goes. What came after it goes away. */
  readonly from: readonly [x: number, y: number, z: number];
  readonly towards: readonly [x: number, z: number];
  /** In how many metres it gets to the height of the circle. */
  readonly climbs: number;
}

export const turningCircles: readonly TurningCircle[] = [
  // The spa of Arteixo. Its street comes in by one side, as it does there
  {
    at: [-26.7, 3.627, -0.7],
    radius: 1.96,
    island: 0.88,
    corner: 1.2,
    from: [-26.517, 3.634, -4.079],
    towards: [-0.341, 0.94],
    climbs: 1.5,
  },
  // Under the Tower of Hercules
  {
    at: [47.2, 5.921, -84.96],
    radius: 1.31,
    island: 0.34,
    corner: 0.9,
    from: [45.743, 5.693, -84.092],
    towards: [0.8605, -0.5095],
    climbs: 1,
  },
];

/**
 * What is painted goes over the asphalt. Points travel in steps of a centimetre and a half, and with less than that
 * between them one shows through the other.
 */
const over = { setts: 0.018, paint: 0.024 } as const;

/** An angle that looks round, in radians. */
const roundness = 0.09;

/** A point of the road, seen from the street: how far along it, and how far to the right. */
interface Spot {
  readonly along: number;
  readonly right: number;
}

const length = ({ along, right }: Spot) => Math.hypot(along, right);
const plus = (one: Spot, other: Spot, times = 1): Spot => ({
  along: one.along + other.along * times,
  right: one.right + other.right * times,
});
const between = (from: Spot, to: Spot): Spot => plus(to, from, -1);

/** Points of a piece of a circle, from one angle to another one. As many for the same angles, however big it is. */
function arc(middle: Spot, radius: number, from: number, to: number): readonly Spot[] {
  const steps = Math.max(2, Math.ceil(Math.abs(to - from) / roundness));
  return Array.from({ length: steps + 1 }, (_, index) => {
    const angle = from + ((to - from) * index) / steps;
    return {
      along: middle.along + Math.cos(angle) * radius,
      right: middle.right + Math.sin(angle) * radius,
    };
  });
}

const angleOf = ({ along, right }: Spot) => Math.atan2(right, along);
/** The same angle, less than half a turn away from another one. */
const near = (angle: number, other: number) =>
  other + Math.atan2(Math.sin(angle - other), Math.cos(angle - other));

/** Where the middle of the circle is, seen from the street. */
export function middleOf({ at, from, towards: [east, south] }: TurningCircle): Spot {
  const [x, z] = [at[0] - from[0], at[2] - from[2]];
  return { along: x * east + z * south, right: -x * south + z * east };
}

/** One of the two corners of the mouth: where it is round, and where it touches the street and the circle. */
export function cornerOf(circle: TurningCircle, side: 1 | -1) {
  const middle = middleOf(circle);
  const { radius, corner } = circle;
  const right = side * (street.asphalt + corner);
  const reach = (radius + corner) ** 2 - (right - middle.right) ** 2;
  const round: Spot = { along: middle.along - Math.sqrt(reach), right };
  const onStreet: Spot = { along: round.along, right: side * street.asphalt };
  const onCircle = plus(middle, between(middle, round), radius / (radius + corner));
  return { round, onStreet, onCircle };
}

/**
 * The edge of the asphalt on one side, from the street to the circle, `out` metres outside of it. The straight bit, the
 * corner, and there it touches the circle.
 */
export function edgeOf(circle: TurningCircle, side: 1 | -1, out = 0): readonly Spot[] {
  const { round, onStreet, onCircle } = cornerOf(circle, side);
  const from = angleOf(between(round, onStreet));
  const to = near(angleOf(between(round, onCircle)), from);
  const corner = arc(round, circle.corner - out, from, to);
  return [{ along: 0, right: side * (street.asphalt + out) }, ...corner];
}

interface Paper {
  readonly positions: number[];
  readonly roads: number[];
  readonly order: number[];
}

/** A point of a strip: where it is, whether it is of the second line, and how much of the strip there is before it. */
interface Laid extends Spot {
  readonly isOther: boolean;
  readonly walked: number;
}

/** Every face looks up, whichever side it was begun from. */
function addFace({ positions, order }: Paper, a: number, b: number, c: number): void {
  const [x = 0, z = 0] = [positions[a * 3], positions[a * 3 + 2]];
  const [east, south] = [(positions[b * 3] ?? 0) - x, (positions[b * 3 + 2] ?? 0) - z];
  const [otherEast, otherSouth] = [(positions[c * 3] ?? 0) - x, (positions[c * 3 + 2] ?? 0) - z];
  const looksUp = south * otherEast - east * otherSouth > 0;
  order.push(...(looksUp ? [a, b, c] : [a, c, b]));
}

/** Joins two lines of points, one on each side, with a strip. `says` tells the shader what each point is. */
function lay(
  paper: Paper,
  circle: TurningCircle,
  one: readonly Spot[],
  other: readonly Spot[],
  says: (point: Laid) => readonly number[],
  up = 0,
): void {
  const { at, from, towards, climbs } = circle;
  const [east, south] = towards;
  const first = paper.positions.length / 3;
  let walked = 0;
  for (const [index, spot] of one.entries()) {
    const before = one[index - 1];
    if (before) walked += length(between(before, spot));
    const across = other[index] ?? spot;
    for (const [isOther, { along, right }] of [
      [false, spot],
      [true, across],
    ] as const) {
      const high = from[1] + (at[1] - from[1]) * Math.min(1, Math.max(0, along / climbs));
      paper.positions.push(
        from[0] + along * east - right * south,
        high + up,
        from[2] + along * south + right * east,
      );
      paper.roads.push(...says({ along, right, isOther, walked }));
    }
  }
  for (let index = 0; index + 1 < one.length; index++) {
    const corner = first + index * 2;
    addFace(paper, corner, corner + 1, corner + 2);
    addFace(paper, corner + 1, corner + 3, corner + 2);
  }
}

const white = (): readonly number[] => [0, 0, kinds.white, 1];

/** The mouth, the circle, its lines and its pavement: all the points, and what each one of them is. */
export function drawCircle(circle: TurningCircle): Paper {
  const paper: Paper = { positions: [], roads: [], order: [] };
  const middle = middleOf(circle);
  const { radius, island } = circle;
  const asphalt = ({ along, right }: Spot) => [
    along - middle.along,
    right - middle.right,
    kinds.asphalt,
    radius,
  ];
  const [left, right] = ([-1, 1] as const).map((side) => cornerOf(circle, side));
  if (!left || !right) return paper;
  const starts = angleOf(between(middle, right.onCircle));
  // The long way round, by the far side of the street
  const ends = starts - (Math.PI * 2 - Math.abs(starts - angleOf(between(middle, left.onCircle))));
  const goesRound = (at: number, from = starts, to = ends) => arc(middle, at, from, to);
  const whole = (at: number) => arc(middle, at, 0, Math.PI * 2);

  const [mouthLeft, mouthRight] = [edgeOf(circle, -1), edgeOf(circle, 1)];
  const steps = Math.max(mouthLeft.length, mouthRight.length);
  const evenly = (edge: readonly Spot[]) =>
    Array.from({ length: steps }, (_, index) => {
      const place = (index / (steps - 1)) * (edge.length - 1);
      const [one, other] = [edge[Math.floor(place)], edge[Math.ceil(place)]];
      return one && other ? plus(one, between(one, other), place % 1) : { along: 0, right: 0 };
    });
  lay(paper, circle, evenly(mouthLeft), evenly(mouthRight), asphalt);
  lay(paper, circle, whole(island), whole(radius), asphalt);

  const [inset, wide] = [0.075, 0.042];
  for (const side of [-1, 1] as const) {
    const [outer, inner] = [edgeOf(circle, side, -inset), edgeOf(circle, side, -inset - wide)];
    lay(paper, circle, outer, inner, white, over.paint);
    // Along the pavement the shader wants to know how far from the middle of the street somebody is
    const [kerb, grass] = [
      edgeOf(circle, side),
      edgeOf(circle, side, street.pavement - street.asphalt),
    ];
    lay(paper, circle, kerb, grass, ({ isOther, walked }) => [
      side * (isOther ? street.pavement : street.asphalt - 0.04),
      walked,
      kinds.street,
      street.pavement,
    ]);
  }
  lay(
    paper,
    circle,
    goesRound(radius - inset),
    goesRound(radius - inset - wide),
    white,
    over.paint,
  );
  lay(paper, circle, whole(island + 0.16), whole(island + 0.16 + wide), white, over.paint);
  lay(
    paper,
    circle,
    whole(island - 0.02),
    whole(island + 0.13),
    ({ along, right: aside }) => [along - middle.along, aside - middle.right, kinds.setts, island],
    over.setts,
  );
  lay(
    paper,
    circle,
    goesRound(radius - 0.04),
    goesRound(radius + street.pavement - street.asphalt),
    ({ isOther, walked }) => [
      isOther ? street.pavement : street.asphalt - 0.04,
      walked,
      kinds.street,
      street.pavement,
    ],
  );
  // Who comes in waits for who is going round: only their half of the mouth
  const nose = angleOf(between(middle, { along: right.onCircle.along, right: 0 }));
  const line = [starts, near(nose, starts)] as const;
  lay(
    paper,
    circle,
    goesRound(radius - 0.02, ...line),
    goesRound(radius + 0.045, ...line),
    ({ walked }) => [0, walked, kinds.givesWay, 0.19],
    over.paint,
  );
  return paper;
}

/** What is left of the street after its last row: it went on under the circle. */
function cutStreet(primitive: Primitive, circle: TurningCircle): number {
  const [position, road, indices] = [
    primitive.getAttribute('POSITION'),
    primitive.getAttribute('_ROAD'),
    primitive.getIndices(),
  ];
  if (!position || !road || !indices) return 0;
  const { from, towards, radius } = circle;
  const [east, south] = towards;
  const isAfter = (index: number) => {
    const [x = 0, , z = 0] = position.getElement(index, []);
    const [, , kind = -1]: readonly number[] = road.getElement(index, [0, 0, 0, 0]);
    const along = (x - from[0]) * east + (z - from[2]) * south;
    const aside = Math.abs(-(x - from[0]) * south + (z - from[2]) * east);
    return (
      kind === kinds.street &&
      along > -0.02 &&
      aside < street.pavement + 0.05 &&
      along < length(middleOf(circle)) + radius
    );
  };
  const corners = Array.from({ length: indices.getCount() }, (_, index) =>
    indices.getScalar(index),
  );
  const kept = corners.filter((_, index) => {
    const first = index - (index % 3);
    return !corners.slice(first, first + 3).every(isAfter);
  });
  indices.setArray(Uint32Array.from(kept));
  return (corners.length - kept.length) / 3;
}

/** Ends each street with its circle, made of the same asphalt as all the roads. Says how many faces came and went. */
export function endStreets(document: Document): { readonly came: number; readonly went: number } {
  const roads = document
    .getRoot()
    .listMeshes()
    .flatMap((mesh) => mesh.listPrimitives().map((primitive) => ({ mesh, primitive })))
    .filter(({ primitive }) => primitive.getAttribute('_ROAD'));
  const [first] = roads;
  if (!first) return { came: 0, went: 0 };
  let [came, went] = [0, 0];
  for (const circle of turningCircles) {
    for (const { primitive } of roads) went += cutStreet(primitive, circle);
    const { positions, roads: says, order } = drawCircle(circle);
    const points = positions.length / 3;
    const [buffer] = document.getRoot().listBuffers();
    const numbers = (values: readonly number[], type: 'VEC3' | 'VEC4') =>
      document
        .createAccessor()
        .setType(type)
        .setArray(Float32Array.from(values))
        .setBuffer(buffer ?? null);
    const flat = Array.from({ length: points }, () => [0, 1, 0]).flat();
    const primitive = document
      .createPrimitive()
      .setMaterial(first.primitive.getMaterial())
      .setAttribute('POSITION', numbers(positions, 'VEC3'))
      .setAttribute('NORMAL', numbers(flat, 'VEC3'))
      .setAttribute('_ROAD', numbers(says, 'VEC4'))
      .setAttribute(
        '_MARKS',
        numbers(
          Array.from({ length: points * 3 }, () => 0),
          'VEC3',
        ),
      )
      .setIndices(
        document
          .createAccessor()
          .setType('SCALAR')
          .setArray(Uint32Array.from(order))
          .setBuffer(buffer ?? null),
      );
    first.mesh.addPrimitive(primitive);
    came += order.length / 3;
  }
  return { came, went };
}
