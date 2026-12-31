/** On the plane that cuts her in two: how high, and how far to where she looks. In metres. */
export interface Spot {
  readonly up: number;
  readonly on: number;
}

const at = (up: number, on: number): Spot => ({ up, on });

/**
 * Where a dog bends, as `art/pieces/copita.py` models her: standing, with her nose to the south. An elbow is behind and a
 * knee in front, and what looks like a knee that bends the wrong way is her heel.
 */
export const joints = {
  chest: at(0.315, 0.165),
  loin: at(0.385, -0.03),
  neck: at(0.39, 0.17),
  head: at(0.528, 0.245),
  /** What she sits on. */
  rump: at(0.298, -0.248),
  /** Where each part of it begins, and its tip. */
  tail: [
    at(0.416, -0.232),
    at(0.458, -0.292),
    at(0.524, -0.332),
    at(0.6, -0.326),
    at(0.652, -0.276),
  ],
  front: {
    hip: at(0.315, 0.165),
    knee: at(0.226, 0.127),
    heel: at(0.085, 0.143),
    toe: at(0, 0.163),
  },
  back: {
    hip: at(0.342, -0.165),
    knee: at(0.238, -0.104),
    heel: at(0.128, -0.212),
    toe: at(0, -0.187),
  },
} as const;

export type End = 'front' | 'back';
/** The bones of a leg, from the body down. */
export const bonesOf: Readonly<Record<End, readonly [hip: string, knee: string, heel: string]>> = {
  front: ['arm', 'forearm', 'paw'],
  back: ['thigh', 'shin', 'foot'],
};
export interface Leg {
  readonly end: End;
  readonly side: 'left' | 'right';
  /** When it lands, in parts of a stride: at a gallop, first the ones in front, and at a trot, crossed. */
  readonly gallops: number;
  readonly trots: number;
}
export const legs: readonly Leg[] = [
  { end: 'front', side: 'left', gallops: 0, trots: 0 },
  { end: 'front', side: 'right', gallops: 0.12, trots: 0.5 },
  { end: 'back', side: 'left', gallops: 0.52, trots: 0.5 },
  { end: 'back', side: 'right', gallops: 0.63, trots: 1 },
];

/** Where the end of a foot is, and how much its heel is up, in radians. */
export interface Foot extends Spot {
  readonly turn: number;
}

/** How she is: her back, in radians from how she stands, and where she puts each foot. */
export interface Stance {
  /** How much higher her shoulders are. */
  readonly up: number;
  readonly chest: number;
  readonly loin: number;
  readonly neck: number;
  readonly head: number;
  /** Each part of her tail, from its root. */
  readonly tail: readonly [number, number, number, number];
  readonly feet: readonly [Foot, Foot, Foot, Foot];
}

/** What each joint of a leg turns. */
export interface Bend {
  readonly hip: number;
  readonly knee: number;
  readonly heel: number;
}

const whole = Math.PI * 2;
const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;
const soften = (t: number) => t * t * (3 - 2 * t);
const within = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));

/** With a plus, what is up goes to where she looks. */
const turned = ({ up, on }: Spot, angle: number): Spot => {
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  return at(up * cos - on * sin, up * sin + on * cos);
};
const from = (one: Spot, other: Spot): Spot => at(one.up - other.up, one.on - other.on);
const and = (one: Spot, other: Spot): Spot => at(one.up + other.up, one.on + other.on);
const lengthOf = ({ up, on }: Spot) => Math.hypot(up, on);
const wayOf = ({ up, on }: Spot) => Math.atan2(on, up);
/** The same turn, by the short way. */
const short = (angle: number) => angle - whole * Math.round(angle / whole);

/** Where something of her back half is, once her back bends. */
export function onRump({ up, chest, loin }: Stance, spot: Spot): Spot {
  const middle = and(joints.chest, turned(from(joints.loin, joints.chest), chest));
  return and(at(up, 0), and(middle, turned(from(spot, joints.loin), chest + loin)));
}

/** Where a leg hangs from, and how much what carries it has turned. */
const rootOf = (stance: Stance, end: End): readonly [Spot, number] =>
  end === 'front'
    ? [and(joints.chest, at(stance.up, 0)), stance.chest]
    : [onRump(stance, joints.back.hip), stance.chest + stance.loin];

/** How a leg bends for its foot to be where it has to. A leg that does not get there is as long as it can be. */
export function bendOf(stance: Stance, index: number): Bend {
  const leg = legs[index];
  const foot = stance.feet[index];
  if (!leg || !foot) return { hip: 0, knee: 0, heel: 0 };
  const { hip, knee, heel, toe } = joints[leg.end];
  const [root, over] = rootOf(stance, leg.end);
  const [thigh, shin] = [from(knee, hip), from(heel, knee)];
  const [long, low] = [lengthOf(thigh), lengthOf(shin)];
  const wanted = from(from(foot, turned(from(toe, heel), foot.turn)), root);
  const far = within(lengthOf(wanted), Math.abs(long - low) + 0.002, long + low - 0.0005);
  const opens = Math.acos(within((long ** 2 + far ** 2 - low ** 2) / (2 * long * far), -1, 1));
  const way = wayOf(wanted) + (leg.end === 'front' ? opens : -opens);
  const [ends, bends] = [turned(at(far, 0), wayOf(wanted)), turned(at(long, 0), way)];
  const thighTurns = way - wayOf(thigh);
  const shinTurns = wayOf(from(ends, bends)) - wayOf(shin);
  return {
    hip: short(thighTurns - over),
    knee: short(shinTurns - thighTurns),
    heel: short(foot.turn - shinTurns),
  };
}

/** Where a foot ends once its leg has bent. For the tests, and it is what is seen. */
export function toeOf(stance: Stance, index: number, { hip, knee, heel }: Bend): Spot {
  const own = joints[legs[index]?.end ?? 'front'];
  const [root, over] = rootOf(stance, legs[index]?.end ?? 'front');
  const onKnee = and(root, turned(from(own.knee, own.hip), over + hip));
  const onHeel = and(onKnee, turned(from(own.heel, own.knee), over + hip + knee));
  return and(onHeel, turned(from(own.toe, own.heel), over + hip + knee + heel));
}

/** From a trot to a gallop, which is another way of moving and not the same one faster. */
const hurryOf = (effort: number) => soften(within((effort - 0.45) / 0.45, 0, 1));

/** Metres of the model that she moves on in a stride. At a trot she takes short steps, and many. */
export const strideAt = (effort: number): number => mix(0.4, 1.05, hurryOf(effort));

/** Where each foot goes in the air: how high, and how much it folds. */
const swings = {
  front: { middle: 0.178, high: 0.115, folds: 1.25, leaves: 0.55 },
  back: { middle: -0.15, high: 0.095, folds: 0.65, leaves: 0.7 },
} as const;

/**
 * A foot in its turn, from 0 to 1. While it is on the ground it goes back as fast as she goes on, so it stays where it was
 * put, and then it comes forward through the air.
 */
function footAt(end: End, turn: number, onGround: number, stride: number, effort: number): Foot {
  const { middle, high, folds, leaves } = swings[end];
  const reach = (stride * onGround) / 2;
  const [lands, goes] = [-0.18 * effort, leaves * (0.45 + 0.55 * effort)];
  if (turn < onGround) {
    const part = turn / onGround;
    const up = part ** 3;
    return { up: 0, on: middle + reach * (1 - 2 * part), turn: mix(lands, goes, up) };
  }
  const part = (turn - onGround) / (1 - onGround);
  const lift = Math.sin(part * Math.PI);
  return {
    up: lift * high * (0.45 + 0.55 * effort),
    on: middle - reach * Math.cos(part * Math.PI),
    turn: mix(goes, lands, soften(part)) + folds * lift * (0.35 + 0.65 * effort),
  };
}

/** Running, or at a trot when there is no hurry. `step` is in radians: a whole turn is a stride. */
export function run(step: number, effort: number): Stance {
  const hurry = hurryOf(effort);
  const onGround = mix(0.56, 0.27, hurry);
  const stride = strideAt(effort);
  const foot = ({ end, gallops, trots }: Leg): Foot => {
    const turn = step / whole + mix(trots, gallops, hurry);
    return footAt(end, turn - Math.floor(turn), onGround, stride, effort);
  };
  const [one, two, three, four] = legs;
  if (!one || !two || !three || !four) throw new Error('A dog has four legs');
  // Her back gathers when her hind feet come forward, and opens when they push
  const chest = 0.085 * Math.cos(step - 0.5) * hurry;
  const bounce = mix(0.007 * Math.cos(step * 2), 0.026 * Math.cos(step - 3.5), hurry);
  return {
    up: effort * (bounce - 0.02),
    chest,
    loin: -0.3 * Math.cos(step - 2.5) * hurry,
    neck: 0.34 * hurry - chest * 0.7,
    head: -0.3 * hurry - chest * 0.3 + 0.05 * Math.cos(step - 1) * hurry,
    tail: [
      -0.5 * hurry + 0.1 * Math.sin(step) * hurry,
      -0.12 * hurry + 0.12 * Math.sin(step - 0.7) * hurry,
      -0.1 * hurry + 0.14 * Math.sin(step - 1.4) * hurry,
      0.16 * Math.sin(step - 2.1) * hurry,
    ],
    feet: [foot(one), foot(two), foot(three), foot(four)],
  };
}

const planted: Foot = { up: 0, on: joints.front.toe.on + 0.004, turn: 0 };
/** Her heels are on the ground, and her feet flat in front of them. */
const tucked: Foot = { up: 0, on: 0.098, turn: -1.16 };

/** Sitting down, all of her: her rump on the ground, her heels too, and her tail lying behind. */
export const sitting: Stance = {
  up: 0.004,
  chest: -0.7,
  loin: -0.44,
  neck: 0.46,
  head: 0.22,
  tail: [0.13, -0.05, -0.44, -0.46],
  feet: [planted, planted, tucked, tucked],
};

const between = (one: Foot, other: Foot, amount: number): Foot => ({
  // They are lifted a bit to be put somewhere else
  up: mix(one.up, other.up, amount) + Math.sin(amount * Math.PI) * 0.012,
  on: mix(one.on, other.on, amount),
  turn: mix(one.turn, other.turn, amount),
});

/** From one to the other. The feet go by the ground, and the legs do what they have to. */
export function blend(one: Stance, other: Stance, amount: number): Stance {
  if (amount <= 0) return one;
  if (amount >= 1) return other;
  const [a, b, c, d] = one.feet;
  const [e, f, g, h] = other.feet;
  const [k, l, m, n] = one.tail;
  const [o, p, q, r] = other.tail;
  return {
    up: mix(one.up, other.up, amount),
    chest: mix(one.chest, other.chest, amount),
    loin: mix(one.loin, other.loin, amount),
    neck: mix(one.neck, other.neck, amount),
    head: mix(one.head, other.head, amount),
    tail: [mix(k, o, amount), mix(l, p, amount), mix(m, q, amount), mix(n, r, amount)],
    feet: [
      between(a, e, amount),
      between(b, f, amount),
      between(c, g, amount),
      between(d, h, amount),
    ],
  };
}

/** The same, in the air: she goes up looking up, with her front feet gathered and the others hanging behind. */
export function jumping(stance: Stance, height: number): Stance {
  if (height <= 0) return stance;
  const hang = ({ up, on, turn }: Foot, gathers: number, back: number): Foot => ({
    up: up + height * gathers,
    on: on - height * back,
    turn: turn + height * 3,
  });
  const [a, b, c, d] = stance.feet;
  const chest = height * 1.2;
  return {
    ...stance,
    up: stance.up + height,
    chest: stance.chest - chest,
    neck: stance.neck + chest * 0.4,
    head: stance.head + chest * 0.3,
    feet: [hang(a, 1.25, -0.05), hang(b, 1.35, 0.1), hang(c, 0.72, 0.3), hang(d, 0.68, 0.45)],
  };
}

/** What each of her bones turns across her, by its name. For who puts her in a picture without the website. */
export function turnsOf(stance: Stance): ReadonlyMap<string, number> {
  const { chest, loin, neck, head, tail } = stance;
  const back = Object.entries({ chest, loin, neck, head });
  return new Map([
    ...back,
    ...tail.map((turn, part) => [`tail-${part}`, turn] as const),
    ...legs.flatMap(({ end, side }, index) => {
      const { hip, knee, heel } = bendOf(stance, index);
      return bonesOf[end].map(
        (bone, joint) => [`${bone}-${side}`, [hip, knee, heel][joint] ?? 0] as const,
      );
    }),
  ]);
}
