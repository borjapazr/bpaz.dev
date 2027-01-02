import { DoubleSide, Group, Mesh, MeshLambertMaterial, Object3D, Vector3 } from 'three';

import { type Point3, turnTowards } from '../../domain/camera.ts';
import {
  borjaPlace,
  dareAt,
  hosePlace,
  isForBoth,
  isTimeFor,
  type Outside,
  type Plan,
  placeOf,
  planFor,
  runsHome,
  wayHome,
} from '../../domain/life/brothers.ts';
import { boutTakes, clashAt, clashes, fencerAt, flashAt, wristAt } from '../../domain/life/duel.ts';
import {
  ballAt,
  ballRadius,
  type Brother,
  goal,
  knocks,
  meadow,
  playerAt,
  roundTakes,
  tall,
} from '../../domain/life/game.ts';
import { flyerAt } from '../../domain/life/kite.ts';
import { portraitOfBrothers } from '../../domain/life/portrait.ts';
import { handOf, mixPoses, type Pose, type Stance } from '../../domain/life/pose.ts';
import { jumperAt, puddle, splashAge } from '../../domain/life/puddles.ts';
import { nightTakes, stargazerAt } from '../../domain/life/stars.ts';
import { add } from '../../domain/vector.ts';
import { extendMaterial } from '../materials/extend-material.ts';
import { streetLight } from '../materials/street-light.ts';
import type { Borja } from './borja.ts';
import { createFigure } from './figure.ts';
import { createHose, createWater } from './hose.ts';
import { createKite } from './kite.ts';
import { type Moving, shapeOf } from './moving.ts';
import { createPuddle } from './puddle.ts';
import { createShade } from './shade.ts';
import { createSpot, createSword } from './swords.ts';
import { roundToy, type Toy, toyWhile } from './toys.ts';

/** Seconds of a plan before he thinks of something else. */
const patience = { least: 90, most: 210 } as const;
/** How thick somebody is, lying on their back. */
const onTheGrass = 0.13;
/** From farther than this, nobody notices who comes or goes. */
const tooFarToSee = 75;
const swordColours: Readonly<Record<Brother, string>> = { mauro: '#ff4b3a', borja: '#5b9bff' };

export type BrotherSecret = 'mauro' | 'swords';

interface Options {
  readonly borja: () => Borja | null;
  readonly eye: () => Vector3;
  /** Whether a point is on the screen, with nothing of the page over it. */
  readonly isSeen: (at: Point3) => boolean;
  /** Whether somebody has come to see Borja: then he is at home. */
  readonly isWanted: () => boolean;
  readonly isStill: boolean;
  readonly onFound: (who: BrotherSecret, saying: number) => void;
  readonly onSound: (what: 'ball' | 'clash' | 'splash', at: Point3, strength: number) => void;
  /** Something has left in a hurry. */
  readonly onHurry: (at: Point3) => void;
}

export interface Brothers extends Moving {
  /** They have their swords out. */
  readonly areFencing: boolean;
  readonly toys: readonly Toy[];
  /** Somebody has come only to see this. Null when they have gone. */
  summon(who: BrotherSecret | null): void;
  /** Starts something now, without asking anybody. */
  begin(plan: Plan): void;
}

const standing: Pose = {
  left: [0.14, 0, 0.22, 0.06],
  right: [0.14, 0, 0.22, 0.06],
  crouch: 0,
  lean: 0,
  yaw: 0,
  pitch: 0,
};
const running: Pose = { ...standing, crouch: 0.16, lean: 0.24 };

/** With the ball under his arm, or without it, and his arms at the pace of his legs. */
function runningAt(stride: number): Pose {
  const swing = Math.sin(stride) * 0.75;
  return { ...running, left: [0.2, -swing, 1.35, 0.25], right: [0.2, swing, 1.35, 0.25] };
}

/** Somebody who runs to the square, at so many metres from the meadow. */
function runner(far: number): Stance {
  const { x, y, z, turn } = wayHome.at(Math.max(0, far));
  const stride = (far / 1.5) * Math.PI * 2;
  return {
    x,
    y,
    z,
    up: Math.abs(Math.sin(stride)) * 0.05,
    turn: turn + Math.PI / 2,
    stride,
    effort: 1.25,
    pose: runningAt(stride),
  };
}

function onMeadow(stance: Stance): Stance {
  return { ...stance, x: meadow.x + stance.x, y: meadow.y, z: meadow.z + stance.z };
}
const pointOnMeadow = (point: Point3): Point3 => add(meadow, point);

/**
 * Mauro, who is not always there. It depends on the hour, on the weather and on chance: football, a kite,
 * horns behind his brother's head, the hose, a puddle when it rains, and swords or stars at night. Nobody sees them change of plans.
 */
export function createBrothers(
  file: Group,
  { borja, eye, isSeen, isWanted, isStill, onFound, onSound, onHurry }: Options,
): Brothers {
  const skin = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  extendMaterial(skin, [streetLight]);
  const ball = new Mesh(shapeOf(file, 'move_ball'), skin);
  const horns = new Mesh(shapeOf(file, 'move_horns'), skin);
  // Two goalposts, and each one had somebody inside a while ago
  const posts = new Group();
  for (const [name, side, turn] of [
    ['move_jumper-one', -1, 0.5],
    ['move_jumper-other', 1, 2.4],
  ] as const) {
    const jumper = new Mesh(shapeOf(file, name), skin);
    jumper.position.set(side * (goal.wide / 2 + 0.12), 0, goal.z);
    jumper.rotation.y = turn;
    posts.add(jumper);
  }
  posts.position.set(meadow.x, meadow.y, meadow.z);
  const swords = {
    mauro: createSword(file, swordColours.mauro),
    borja: createSword(file, swordColours.borja),
  };
  const [fingers, others] = [
    file.getObjectByName('move_fingers-left'),
    file.getObjectByName('move_fingers-right'),
  ];
  for (const name of ['ball', 'jumper-one', 'jumper-other', 'horns', 'hilt'])
    file.getObjectByName(`move_${name}`)?.removeFromParent();
  file.traverse((one) => {
    if (one instanceof Mesh) one.material = skin;
  });
  const figure = createFigure(file);
  const mauro = new Group();
  mauro.name = 'mauro';
  mauro.scale.setScalar(tall.mauro);
  mauro.add(file);
  if (fingers) figure.hands.left.attach(fingers);
  if (others) figure.hands.right.attach(others);
  figure.hands.right.add(horns);
  horns.rotation.x = Math.PI;
  figure.hands.right.add(swords.mauro.group);

  const shades = createShade(2, 0.8, 0.62);
  const shadePlace = new Object3D();
  const pools = { mauro: createSpot(2.6, true), borja: createSpot(2.6, true) };
  for (const who of ['mauro', 'borja'] as const)
    pools[who].uniforms.tint.value.set(swordColours[who]);
  const sparks = createSpot(1.5, false);
  sparks.uniforms.tint.value.set('#fff3d0');
  const water = createWater();
  const hose = createHose();
  const kite = createKite();
  const wet = createPuddle();

  let outside: Outside = { night: 0, rain: 0 };
  let plan: Plan = 'away';
  let called: BrotherSecret | null = null;
  let since = 0;
  let left = 0;
  let isFirst = true;
  let isRunningHome = false;
  let visits = 0;
  let aims = 0;
  let own: Stance | null = null;
  const axle = new Vector3();

  const isNoticed = (at: Point3 | null): boolean => {
    if (!at) return false;
    const { x, y, z } = eye();
    return Math.hypot(at.x - x, at.y - y, at.z - z) < tooFarToSee && isSeen(at);
  };
  const wanted = (): keyof typeof portraitOfBrothers | null => {
    // Nobody plays football in the dark: at that hour they are on the grass, looking up
    if (called === 'mauro') return isTimeFor('stars', outside) ? 'stars' : 'game';
    return called === 'swords' && isTimeFor('duel', outside) ? 'duel' : null;
  };

  function begin(next: Plan): void {
    plan = next;
    since = 0;
    isRunningHome = false;
    left = patience.least + Math.random() * (patience.most - patience.least);
    const isAway = plan === 'away';
    mauro.visible = !isAway;
    ball.visible = plan === 'game';
    posts.visible = ball.visible;
    horns.visible = plan === 'horns';
    if (others) others.visible = !horns.visible;
    hose.visible = plan === 'hose';
    kite.whole.visible = plan === 'kite';
    wet.whole.visible = plan === 'puddles';
    water.mesh.visible = plan === 'hose' && !isStill;
    for (const who of ['mauro', 'borja'] as const) {
      swords[who].group.visible = plan === 'duel';
      pools[who].mesh.visible = plan === 'duel';
    }
    sparks.mesh.visible = false;
    shades.visible = !isAway;
    own = null;
    if (!isForBoth(plan)) borja()?.join(null);
  }

  function put(stance: Stance): void {
    own = stance;
    const { x, y, z, up, turn, pose, stride, effort, lies = false } = stance;
    mauro.position.set(x, y + up + (lies ? onTheGrass : 0), z);
    mauro.rotation.set(lies ? -Math.PI / 2 : 0, turn, 0, 'YXZ');
    figure.take(pose, stride, effort);
    figure.head.rotation.set(-pose.pitch, pose.yaw, 0);
    shades.visible = !lies;
    shadePlace.position.set(x, y, z);
    shadePlace.scale.setScalar(Math.max(0.35, 1 - up * 0.6));
    shadePlace.updateMatrix();
    shades.setMatrixAt(0, shadePlace.matrix);
    // The other one has his own
    shadePlace.scale.setScalar(0.0001);
    shadePlace.updateMatrix();
    shades.setMatrixAt(1, shadePlace.matrix);
    shades.instanceMatrix.needsUpdate = true;
  }

  /** It turns as much as the grass makes it turn, round an axis across its way. */
  function roll(to: Point3): void {
    const { x, z } = ball.position;
    const [east, south] = [to.x - x, to.z - z];
    const far = Math.hypot(east, south);
    if (far > 0.0001 && far < 1)
      ball.rotateOnWorldAxis(axle.set(south / far, 0, -east / far), far / ballRadius);
    ball.position.set(to.x, to.y, to.z);
  }

  function play(elapsed: number): void {
    const time = since % roundTakes;
    put(onMeadow(playerAt('mauro', time)));
    borja()?.join(onMeadow(playerAt('borja', time)));
    const at = pointOnMeadow(ballAt(time));
    roll(at);
    for (const [when, strength] of knocks) {
      if (time >= when && time - elapsed < when) onSound('ball', at, strength);
    }
  }

  function fight(elapsed: number): void {
    const time = since % boutTakes;
    for (const who of ['mauro', 'borja'] as const) {
      const stance = onMeadow(fencerAt(who, time));
      if (who === 'mauro') put(stance);
      else borja()?.join(stance);
      swords[who].group.rotation.x = Math.PI / 2 + wristAt(who, time);
      swords[who].power.value = 0.92 + Math.sin(since * 47 + (who === 'mauro' ? 0 : 2)) * 0.08;
      const pool = pools[who];
      pool.mesh.position.set(stance.x, meadow.y + 0.06, stance.z);
      // By day a sword lights nothing but itself
      pool.uniforms.power.value = (0.06 + 0.36 * outside.night) * swords[who].power.value;
    }
    const flash = flashAt(time);
    sparks.mesh.visible = flash > 0.01;
    sparks.uniforms.power.value = flash * (0.85 + Math.random() * 0.15);
    const at = pointOnMeadow(clashAt(time));
    sparks.mesh.position.set(at.x, at.y, at.z);
    sparks.mesh.rotation.z += elapsed * 9;
    if (clashes.some((clash) => time >= clash && time - elapsed < clash)) onSound('clash', at, 0.8);
  }

  /** Behind his brother, on his toes, with two fingers that somebody will see in the picture. */
  function tease(seconds: number): void {
    const dare = isStill ? 1 : dareAt(since);
    const { x, y, z, turn } = borjaPlace;
    const [back, aside] = [0.34 + (1 - dare) * 0.1, 0.08 + dare * 0.09];
    const wiggles = Math.sin(seconds * 7) * 0.05 * dare;
    put({
      x: x - Math.sin(turn) * back + Math.cos(turn) * aside,
      y,
      z: z - Math.cos(turn) * back - Math.sin(turn) * aside,
      up: 0.11 * dare,
      turn: turn - 0.12 * dare,
      stride: 0,
      effort: 0,
      pose: {
        left: [0.22, 0.25, 0.5, 0.2],
        right: [
          0.4 * (1 - dare) - 0.24 * dare + wiggles,
          0.3 + 2.75 * dare,
          1.6 * (1 - dare) + 0.08,
          0,
        ],
        crouch: 0.95 * (1 - dare),
        lean: 0.35 * (1 - dare) + 0.05,
        yaw: -0.15,
        pitch: 0.05 + wiggles,
      },
    });
  }

  function spray(elapsed: number, seconds: number): void {
    const { x, z } = eye();
    // Towards whoever looks, as far as the wall behind him lets him turn
    const towards = Math.atan2(x - hosePlace.x, z - hosePlace.z);
    const wish = Math.max(-1.15, Math.min(1.15, Math.atan2(Math.sin(towards), Math.cos(towards))));
    aims += turnTowards(aims, wish) * (1 - Math.exp(-elapsed * 2.2));
    const sways = Math.sin(seconds * 1.1) * 0.22;
    const stance: Stance = {
      ...hosePlace,
      up: 0,
      turn: aims + sways,
      stride: 0,
      effort: 0,
      pose: {
        left: [0.15, 0.95, 0.75, 0.65],
        right: [0.1, 1.05, 0.62, 0.35],
        crouch: 0.22,
        lean: -0.06,
        yaw: 0,
        pitch: 0.12,
      },
    };
    put(stance);
    if (!isStill) {
      const from = handOf(stance, 'right', tall.mauro);
      water.move(add(from, { x: 0, y: 0.05, z: 0 }), stance.turn, seconds, hosePlace.y);
    }
  }

  /** On their backs, on the grass. Now and then one of them finds something up there. */
  function gaze(): void {
    const time = since % nightTakes;
    put(onMeadow(stargazerAt('mauro', time)));
    borja()?.join(onMeadow(stargazerAt('borja', time)));
  }

  function fly(seconds: number): void {
    put(flyerAt(seconds));
    kite.move(seconds);
  }

  function jumpInIt(elapsed: number): void {
    const { stance, from, to, amount } = jumperAt(since);
    put({ ...stance, pose: mixPoses(from, to, amount) });
    wet.move(since);
    const [age, before] = [splashAge(since), splashAge(Math.max(0, since - elapsed))];
    if (age !== null && before === null) onSound('splash', puddle, 0.4);
  }

  /** Somebody has come to see Borja, and he was playing: both of them run to the square. */
  function runHome(): void {
    const metres = since * runsHome.speed;
    borja()?.join(runner(metres));
    put(runner(metres - runsHome.behind));
    if (metres > wayHome.length) begin('horns');
  }

  /** What they were doing cannot go on, and somebody is looking: they leave in a cloud of dust. */
  function hurry(next: Plan): void {
    const from = placeOf[plan];
    if (from) onHurry({ ...from, y: from.y - 0.7 });
    begin(next);
  }

  function think(): void {
    const isBusy = borja()?.beside !== null;
    const asked = wanted();
    if (asked) {
      if (plan !== asked && !isBusy) hurry(asked);
      return;
    }
    if (isRunningHome) return;
    if (!isTimeFor(plan, outside)) {
      const next = planFor(outside, Math.random(), isWanted());
      if (isNoticed(placeOf[plan])) hurry('away');
      else if (!isBusy || !isForBoth(next)) begin(next);
      return;
    }
    if (isWanted() && isForBoth(plan)) {
      since = 0;
      isRunningHome = true;
      for (const who of ['mauro', 'borja'] as const) {
        swords[who].group.visible = false;
        pools[who].mesh.visible = false;
      }
      sparks.mesh.visible = false;
      ball.visible = false;
      posts.visible = false;
      return;
    }
    if (since < left && !isFirst) return;
    const next = planFor(outside, Math.random(), isWanted());
    if (isBusy && isForBoth(next)) return;
    if (!isFirst && (isNoticed(placeOf[plan]) || isNoticed(placeOf[next]))) return;
    // Borja cannot vanish either
    if (!isFirst && isForBoth(plan) !== isForBoth(next) && isNoticed(placeOf.horns)) return;
    isFirst = false;
    begin(next);
  }

  begin('away');
  /** The other sword goes in the hand of whoever has it. */
  let isArmed = false;
  function arm(): void {
    const hands = borja()?.hands;
    if (isArmed || !hands) return;
    hands.right.add(swords.borja.group);
    isArmed = true;
  }

  /** What they do at this moment, each one in his place. */
  function act(elapsed: number, seconds: number): void {
    if (isRunningHome) runHome();
    else if (plan === 'game') play(elapsed);
    else if (plan === 'duel') fight(elapsed);
    else if (plan === 'stars') gaze();
    else if (plan === 'kite') fly(seconds);
    else if (plan === 'puddles') jumpInIt(elapsed);
    else if (plan === 'horns') tease(seconds);
    else if (plan === 'hose') spray(elapsed, seconds);
  }

  /** A machine that cannot keep up still moves them. For who asks for less movement nobody does. */
  let moves = false;
  /** Nothing moves: if somebody has come to see them they are there, as in a photograph. */
  function hold(): void {
    if (!isStill || moves) return;
    arm();
    const next = wanted() ?? 'away';
    if (plan !== next) begin(next);
    if (next === 'away') return;
    since = portraitOfBrothers[next];
    act(0, 0);
  }

  const everything: Object3D[] = [
    mauro,
    ball,
    posts,
    shades,
    hose,
    kite.whole,
    wet.whole,
    water.mesh,
    sparks.mesh,
    pools.mauro.mesh,
    pools.borja.mesh,
  ];
  const sayingOf: Readonly<Record<Plan, number>> = {
    game: 0,
    horns: 1,
    hose: 2,
    kite: 3,
    puddles: 4,
    stars: 5,
    duel: 0,
    away: 0,
  };
  const found = () => {
    if (plan === 'duel') onFound('swords', visits++);
    else onFound('mauro', sayingOf[plan]);
  };
  return {
    get areFencing() {
      return plan === 'duel' && !isRunningHome;
    },
    objects: everything,
    toys: [
      toyWhile(
        () => own !== null,
        roundToy(() => (own ? { ...own, y: own.y + own.up + 0.75 } : borjaPlace), 0.55, found),
      ),
      toyWhile(
        () => ball.visible,
        roundToy(() => ball.position, 0.25, found),
      ),
      // By night his brother is a knight too
      toyWhile(
        () => plan === 'duel' && !isRunningHome,
        roundToy(() => borja()?.group.position ?? borjaPlace, 0.9, found),
      ),
    ],
    summon(who) {
      called = who;
    },
    begin(next) {
      isFirst = false;
      begin(next);
    },
    paint({ night, rain }) {
      outside = { night, rain };
      hold();
    },
    look: hold,
    move(elapsed, seconds) {
      moves = true;
      arm();
      since += elapsed;
      think();
      act(elapsed, seconds);
    },
  };
}
