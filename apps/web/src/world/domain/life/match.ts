/**
 * A football match as it is seen from the stands of a small stadium: they pass, they dribble, they shoot, and now and
 * then somebody scores. Nobody knows how it is going to end, and it is the same game for whoever has the same luck.
 *
 * Everything is in metres of the pitch and from its middle: `x` goes from one goal to the other.
 */

export interface OnThePitch {
  readonly x: number;
  readonly z: number;
}

export interface Player extends OnThePitch {
  /** Towards where they look, as an angle round the vertical. */
  readonly turn: number;
  /** How fast they run, from 0 to 1, and where their legs are in their step, in radians. */
  readonly pace: number;
  readonly step: number;
  /** From 0 to 1: with their arms up. */
  readonly cheers: number;
  /** From -1 to 1: thrown to one side, as only goalkeepers are. */
  readonly dives: number;
}

/** What a ball does that is heard. */
export type Moment = 'kick' | 'whistle' | 'goal' | 'miss';

export interface Pitch {
  /** Half of its length and half of its width. */
  readonly long: number;
  readonly wide: number;
}

export interface Match {
  readonly players: readonly Player[];
  readonly ball: OnThePitch & { readonly up: number };
  /** How many each side has. */
  readonly score: readonly [number, number];
  /** How loud the people are, from 0 to 1: they hold their breath, and they jump. */
  readonly noise: number;
  /** Moves it on. Says what has been heard meanwhile. */
  play(elapsed: number): readonly Moment[];
}

/** Seven on each side, and the last one of each is in the goal. */
export const teamSize = 7;
const everybody = teamSize * 2;
/** Half of what is between the posts, and how high the bar is. */
export const goalMouth = { wide: 0.42, high: 0.42 } as const;

/** Metres in a second, for people as tall as half a metre. */
const runs = 1.15;
const strolls = 0.35;
const passes = 3;
const shoots = 4.6;
const rolls = 4;
const throwsHimself = 2.6;
/** Metres of two steps. */
const stride = 0.42;
/** From how near a ball is controlled, and how far from the feet it goes. */
const controls = 0.13;
const ahead = 0.1;
const dribbles = { least: 0.35, most: 1.3 } as const;
const celebrates = 3.6;
/** Seconds that the ball waits in the middle before the whistle, and after a goal kick. */
const waits = 1.1;

/** Where each one lives when nothing happens, in parts of their half: from their goal, and to a side. */
const homes: readonly (readonly [far: number, aside: number])[] = [
  [0.42, -0.5],
  [0.42, 0.5],
  [0.8, 0],
  [1.02, -0.62],
  [1.02, 0.62],
  [1.34, 0.08],
  [0.05, 0],
];

interface Runner {
  x: number;
  z: number;
  turn: number;
  pace: number;
  step: number;
  cheers: number;
  dives: number;
}

type Phase =
  | { readonly is: 'waits'; readonly for: number; left: number }
  | { readonly is: 'runs'; readonly who: number; left: number }
  | {
      readonly is: 'flies';
      readonly from: OnThePitch;
      readonly to: OnThePitch;
      readonly lasts: number;
      readonly high: number;
      readonly ends: 'control' | 'goal' | 'saved' | 'out';
      readonly who: number;
      since: number;
    }
  | { readonly is: 'celebrates'; readonly who: number; left: number };
type In<Name extends Phase['is']> = Extract<Phase, { readonly is: Name }>;

const distance = (one: OnThePitch, other: OnThePitch) =>
  Math.hypot(one.x - other.x, one.z - other.z);
const clamp = (value: number, most: number) => Math.min(most, Math.max(-most, value));
const teamOf = (index: number) => (index < teamSize ? 0 : 1);
const isKeeper = (index: number) => index % teamSize === teamSize - 1;
/** The one of each side that begins, from the middle. */
const starter = (team: number) => team * teamSize + 5;
/** Towards which goal each side plays: the first one, to the right. */
const wayOf = (index: number) => (teamOf(index) === 0 ? 1 : -1);

/** Always the same numbers after the same one. */
function luckFrom(seed: number): () => number {
  let state = Math.imul(seed + 1, 2_654_435_761) >>> 0;
  return () => {
    state = (Math.imul(state ^ (state >>> 15), 2_246_822_519) + 1_831_565_813) >>> 0;
    return ((state ^ (state >>> 13)) >>> 0) / 4_294_967_296;
  };
}

export function createMatch({ long, wide }: Pitch, seed: number): Match {
  const luck = luckFrom(seed);
  const homeOf = (index: number): OnThePitch => {
    const [far = 0, aside = 0] = homes[index % teamSize] ?? [];
    return { x: wayOf(index) * (far - 1) * long, z: aside * wide };
  };
  const runners: Runner[] = Array.from({ length: everybody }, (_, index) => ({
    ...homeOf(index),
    turn: (wayOf(index) * Math.PI) / 2,
    pace: 0,
    step: index * 1.3,
    cheers: 0,
    dives: 0,
  }));
  const score: [number, number] = [0, 0];
  const ball = { x: 0, z: 0, up: 0 };
  let noise = 0.35;
  let phase: Phase = { is: 'waits', for: starter(0), left: waits };
  let heard: Moment[] = [];

  const at = (index: number): Runner =>
    runners[index] ?? { ...ball, turn: 0, pace: 0, step: 0, cheers: 0, dives: 0 };

  /** The ball goes there along the ground: from hand to hand to the middle, or with whoever has it. */
  function roll(to: OnThePitch, elapsed: number): void {
    const left = distance(ball, to);
    const part = left > 1e-4 ? Math.min(1, (rolls * elapsed) / left) : 1;
    ball.x += (to.x - ball.x) * part;
    ball.z += (to.z - ball.z) * part;
  }

  /** Goes there as fast as they can, or as fast as they want, looking at where they go or at the ball. */
  function go(index: number, to: OnThePitch, speed: number, elapsed: number): void {
    const one = at(index);
    const left = distance(one, to);
    const walked = Math.min(left, speed * elapsed);
    const isMoving = left > 0.02;
    if (isMoving) {
      one.x = clamp(one.x + ((to.x - one.x) / left) * walked, long);
      one.z = clamp(one.z + ((to.z - one.z) / left) * walked, wide);
    }
    const looks = isMoving && speed > strolls ? to : ball;
    const wanted = Math.atan2(looks.x - one.x, looks.z - one.z);
    const aside = Math.atan2(Math.sin(wanted - one.turn), Math.cos(wanted - one.turn));
    one.turn += aside * (1 - Math.exp(-elapsed * 9));
    const pace = isMoving ? Math.min(1, speed / runs) : 0;
    one.pace += (pace - one.pace) * (1 - Math.exp(-elapsed * 8));
    one.step += (walked / stride) * Math.PI * 2;
  }

  function fly(
    to: OnThePitch,
    speed: number,
    high: number,
    ends: 'control' | 'goal' | 'saved' | 'out',
    who: number,
  ): void {
    const from = { x: ball.x, z: ball.z };
    phase = {
      is: 'flies',
      from,
      to,
      lasts: Math.max(0.12, distance(from, to) / speed),
      high,
      ends,
      who,
      since: 0,
    };
    heard.push('kick');
  }

  /** To whoever is free and ahead. Or to somebody of the other side, who was in the way. */
  function pass(from: number): void {
    const one = at(from);
    const way = wayOf(from);
    const others = Array.from(
      { length: teamSize },
      (_, own) => teamOf(from) * teamSize + own,
    ).filter((index) => index !== from && !isKeeper(index));
    const rivals = Array.from(
      { length: teamSize },
      (_, own) => (1 - teamOf(from)) * teamSize + own,
    );
    const worth = (index: number) => {
      const other = at(index);
      const free = Math.min(...rivals.map((rival) => distance(at(rival), other)));
      return (
        (other.x - one.x) * way * 0.55 +
        free * 0.9 -
        Math.abs(distance(one, other) - 1.4) * 0.35 +
        luck() * 0.9
      );
    };
    const [best = from] = others.toSorted((a, b) => worth(b) - worth(a));
    const to = at(best);
    // He puts it a step ahead of who receives it
    const target = { x: clamp(to.x + way * 0.18, long * 0.94), z: clamp(to.z, wide * 0.92) };
    const isInTheWay = (rival: number) => {
      const { x, z } = at(rival);
      const [dx, dz] = [target.x - one.x, target.z - one.z];
      const along = ((x - one.x) * dx + (z - one.z) * dz) / Math.max(0.01, dx * dx + dz * dz);
      return (
        along > 0.25 &&
        along < 0.95 &&
        Math.hypot(one.x + dx * along - x, one.z + dz * along - z) < 0.2
      );
    };
    const thief = rivals.find((rival) => isInTheWay(rival) && luck() < 0.5);
    const isLong = distance(one, target) > 2.2;
    if (thief === undefined)
      fly(target, passes * (isLong ? 1.15 : 1), isLong ? 0.5 : 0.04, 'control', best);
    else fly({ x: at(thief).x, z: at(thief).z }, passes, 0.03, 'control', thief);
  }

  function shoot(from: number): void {
    const way = wayOf(from);
    const goal = way * long;
    const fate = luck();
    const ends = fate < 0.2 ? 'goal' : fate < 0.72 ? 'saved' : 'out';
    const side = luck() < 0.5 ? -1 : 1;
    const aside =
      side *
      (ends === 'out'
        ? goalMouth.wide + 0.14 + luck() * 0.3
        : goalMouth.wide * (0.25 + luck() * 0.6));
    const far = ends === 'saved' ? goal - way * 0.08 : goal + way * (ends === 'goal' ? 0.16 : 0.3);
    fly(
      { x: far, z: aside },
      shoots,
      0.1 + luck() * 0.22,
      ends,
      (1 - teamOf(from)) * teamSize + teamSize - 1,
    );
  }

  function arrive(ends: 'control' | 'goal' | 'saved' | 'out', who: number): void {
    if (ends === 'control') {
      phase = { is: 'runs', who, left: dribbles.least + luck() * (dribbles.most - dribbles.least) };
      return;
    }
    if (ends === 'goal') {
      const scorer = 1 - teamOf(who);
      score[scorer] = (score[scorer] ?? 0) + 1;
      noise = 1;
      heard.push('goal');
      const [nearest = starter(scorer)] = Array.from(
        { length: teamSize - 1 },
        (_, own) => scorer * teamSize + own,
      ).toSorted((a, b) => distance(at(a), ball) - distance(at(b), ball));
      phase = { is: 'celebrates', who: nearest, left: celebrates };
      return;
    }
    // It is of the goalkeeper: he keeps it for a moment, and looks for somebody
    noise = Math.max(noise, 0.75);
    heard.push('miss');
    phase = { is: 'waits', for: who, left: waits * 1.2 };
  }

  /** Those who have nothing to do with the ball follow the game from their place. */
  function follow(elapsed: number, busy: number): void {
    const chaser = [0, 1].map((team) => {
      const [first] = Array.from({ length: teamSize - 1 }, (_, own) => team * teamSize + own)
        .filter((index) => index !== busy)
        .toSorted((a, b) => distance(at(a), ball) - distance(at(b), ball));
      return first;
    });
    const holder = busy >= 0 ? teamOf(busy) : -1;
    for (let index = 0; index < everybody; index++) {
      if (index === busy) continue;
      const home = homeOf(index);
      if (isKeeper(index)) {
        const line = -wayOf(index) * long * 0.95;
        go(index, { x: line, z: clamp(ball.z * 0.32, goalMouth.wide * 0.8) }, 0.7, elapsed);
        continue;
      }
      // Who defends goes to the ball, one of them. The rest move as a block
      if (chaser[teamOf(index)] === index && holder !== teamOf(index) && holder !== -1) {
        const back = { x: ball.x - wayOf(index) * 0.16, z: ball.z };
        go(index, back, runs * 0.86, elapsed);
        continue;
      }
      const wanted = {
        x: clamp(home.x + ball.x * 0.52 + Math.sin(index * 2.1 + ball.z) * 0.12, long * 0.9),
        z: clamp(home.z + (ball.z - home.z) * 0.3, wide * 0.9),
      };
      const far = distance(at(index), wanted);
      go(index, wanted, far > 0.35 ? runs * 0.8 : far > 0.08 ? strolls : 0.12, elapsed);
    }
  }

  function dribble(who: number, elapsed: number): void {
    const one = at(who);
    const way = wayOf(who);
    const goal = { x: way * long, z: 0 };
    const rival = Array.from({ length: everybody }, (_, index) => index)
      .filter((index) => teamOf(index) !== teamOf(who))
      .toSorted((a, b) => distance(at(a), one) - distance(at(b), one))[0];
    const near = rival === undefined ? null : at(rival);
    // Away from who comes, and always towards the goal
    const escapes = near && distance(near, one) < 0.45 ? Math.sign(one.z - near.z || 1) * 0.6 : 0;
    const to = {
      x: clamp(one.x + way * 0.8, long * 0.86),
      z: clamp(one.z + escapes + (goal.z - one.z) * 0.25, wide * 0.88),
    };
    go(who, to, runs * 0.82, elapsed);
    const touch = ahead + Math.abs(Math.sin(one.step * 0.5)) * 0.07;
    roll({ x: one.x + Math.sin(one.turn) * touch, z: one.z + Math.cos(one.turn) * touch }, elapsed);
    ball.up *= Math.exp(-elapsed * 14);
  }

  /** What a body does by itself, whatever it is busy with: arms up for a goal, and the goalkeeper through the air. */
  function moveBodies(elapsed: number): void {
    const thrown =
      phase.is === 'flies' && phase.ends !== 'control' && phase.since > phase.lasts * 0.35
        ? phase
        : null;
    for (const [index, one] of runners.entries()) {
      const isHappy =
        phase.is === 'celebrates' && teamOf(index) === teamOf(phase.who) && !isKeeper(index);
      one.cheers += ((isHappy ? 1 : 0) - one.cheers) * (1 - Math.exp(-elapsed * 5));
      const wanted = thrown?.who === index ? Math.sign(thrown.to.z - one.z || 1) : 0;
      one.dives += (wanted - one.dives) * (1 - Math.exp(-elapsed * (wanted === 0 ? 3.5 : 11)));
    }
  }

  /** The ball goes to the middle, or to the feet of the goalkeeper, and somebody comes to begin. */
  function wait(now: In<'waits'>, elapsed: number): void {
    now.left -= elapsed;
    const { for: who } = now;
    const isFromGoal = isKeeper(who);
    const spot = isFromGoal ? { x: -wayOf(who) * long * 0.9, z: ball.z * 0.9 } : { x: 0, z: 0 };
    roll(spot, elapsed);
    ball.up *= Math.exp(-elapsed * 8);
    follow(elapsed, who);
    go(who, { x: spot.x - wayOf(who) * ahead, z: spot.z }, runs, elapsed);
    if (now.left > 0) return;
    if (!isFromGoal) heard.push('whistle');
    pass(who);
  }

  /** Somebody has the ball, until they let it go. */
  function run(now: In<'runs'>, elapsed: number): void {
    now.left -= elapsed;
    const { who } = now;
    dribble(who, elapsed);
    follow(elapsed, who);
    const one = at(who);
    const toGoal = Math.hypot(wayOf(who) * long - one.x, one.z);
    if (toGoal < 1.5 && now.left < 0.55) shoot(who);
    else if (now.left <= 0) pass(who);
  }

  /** The ball is in the air, and who waits for it goes to where it falls. */
  function travel(now: In<'flies'>, elapsed: number): void {
    now.since += elapsed;
    const { from, to, lasts, high, ends, who, since } = now;
    const part = Math.min(1, since / lasts);
    ball.x = from.x + (to.x - from.x) * part;
    ball.z = from.z + (to.z - from.z) * part;
    ball.up = Math.sin(Math.PI * part) * high;
    const isPass = ends === 'control';
    follow(elapsed, isPass ? who : -1);
    if (isPass) go(who, to, runs, elapsed);
    else {
      const keeper = at(who);
      const jump = (to.z * 0.72 - keeper.z) * (1 - Math.exp(-elapsed * 7));
      keeper.z += clamp(jump, throwsHimself * elapsed);
      noise += (0.9 - noise) * (1 - Math.exp(-elapsed * 3));
    }
    const isThere = isPass && part > 0.6 && distance(at(who), ball) < controls;
    if (part >= 1 || isThere) arrive(ends, who);
  }

  /** Those who have scored run to the corner, and the others walk back. */
  function celebrate(now: In<'celebrates'>, elapsed: number): void {
    now.left -= elapsed;
    const { who, left } = now;
    const corner = { x: wayOf(who) * long * 0.86, z: wide * 0.86 * Math.sign(at(who).z || 1) };
    ball.up *= Math.exp(-elapsed * 6);
    for (let index = 0; index < everybody; index++) {
      const isTheirs = teamOf(index) === teamOf(who) && !isKeeper(index);
      if (left < 1.1 || !isTheirs) {
        go(index, homeOf(index), left < 1.1 ? runs : strolls, elapsed);
        continue;
      }
      const around = index * 1.7;
      const spread = index === who ? 0 : 0.24;
      const spot = {
        x: corner.x + Math.cos(around) * spread,
        z: corner.z + Math.sin(around) * spread,
      };
      go(index, spot, runs, elapsed);
    }
    noise = Math.max(noise, 0.95);
    if (left <= 0) phase = { is: 'waits', for: starter(1 - teamOf(who)), left: waits };
  }

  function advance(elapsed: number): void {
    moveBodies(elapsed);
    if (phase.is === 'waits') wait(phase, elapsed);
    else if (phase.is === 'runs') run(phase, elapsed);
    else if (phase.is === 'flies') travel(phase, elapsed);
    else celebrate(phase, elapsed);
    const near = Math.abs(ball.x) / long;
    // The nearer to a goal, the louder they are
    noise += (0.3 + near ** 2 * 0.35 - noise) * (1 - Math.exp(-elapsed * 0.7));
  }

  return {
    players: runners,
    ball,
    score,
    get noise() {
      return noise;
    },
    play(elapsed) {
      heard = [];
      // Never more than a tenth of a second at once: whoever comes back from another tab finds the same match
      for (let left = Math.min(elapsed, 1); left > 1e-6; left -= 0.05)
        advance(Math.min(0.05, left));
      return heard;
    },
  };
}
