import type { SecretId } from '@bpaz/contracts';
import type { Group, Object3D, Vector3 } from 'three';

import { inHand } from '../../../shared/ui/on-phone.ts';
import type { Point3 } from '../../domain/camera.ts';
import type { HeightMap } from '../../domain/height-map.ts';
import type { Plan } from '../../domain/life/brothers.ts';
import type { NightGuestId } from '../../domain/life/night.ts';
import type { CreatureId, WhoIsIn } from '../../domain/life/sea-creatures.ts';
import type { Score, ScoreId } from '../../domain/soundscape.ts';
import { createStage, scoreOf } from '../../domain/stage.ts';
import type { Hearing } from '../../sound/hearing.ts';
import type { Film } from '../camera/film.ts';
import { loadModel } from '../land/load-layer.ts';
import { createLetters, type Letters } from '../materials/letters.ts';
import type { Dust } from '../sky/dust.ts';
import { type Bikes, createBikes } from './bikes.ts';
import type { Borja } from './borja.ts';
import { type Brothers, createBrothers } from './brothers.ts';
import type { Copita } from './copita.ts';
import type { Life } from './create-life.ts';
import type { Moving } from './moving.ts';
import { createNight, type Night } from './night.ts';
import { createRockingStone } from './rocking-stone.ts';
import { createSeaCreatures, type SeaCreatures } from './sea-creatures.ts';
import { createToys, roundToy, type Toy, type Toys } from './toys.ts';
import { createTractor, type Tractor } from './tractor.ts';
import type { Walker } from './traffic.ts';
import { createTwoMagpies, type TwoMagpies } from './two-magpies.ts';
import { createWinks, isWink } from './winks.ts';

interface Options {
  readonly ground: HeightMap;
  readonly tops: HeightMap;
  readonly dust: Dust;
  readonly calm: boolean;
  readonly hearing: () => Hearing | null;
  readonly borja: () => Borja | null;
  /** Whether somebody has come to see him. */
  readonly isBorjaWanted: () => boolean;
  /** From where the visitor looks. */
  readonly eye: () => Vector3;
  /** Whether a point is on the screen, with nothing of the page over it. */
  readonly isSeen: (at: Point3) => boolean;
  /** Some have more than one thing to say. */
  readonly onSecret: (secret: SecretId, saying: number) => void;
  /** The scene that the camera is following, by its music. */
  readonly filming: () => ScoreId | null;
  /** Something has begun that the camera should follow. */
  readonly onFilm: (film: Film) => void;
  /** The card learns how to draw something before it is seen. */
  readonly prepare: (objects: readonly Object3D[]) => Promise<unknown>;
}

export interface Secrets extends Pick<Toys, 'find'> {
  /** More of what answers when it is pressed. */
  addToys(more: readonly Toy[]): void;
  /** The stones of the name are here. */
  bringLetters(layer: Group): void;
  bringCopita(copita: Copita): void;
  /** Who lives in the sea. Still means only what does not come up by itself. */
  bringCreatures(boatsIn: Life['boatsIn'], isStill: boolean): Promise<Moving>;
  /** What can be played with at any time: the bikes, the tractor and the stone. */
  bringToys(isStill: boolean): Promise<Moving>;
  /** Mauro, who is not always there. */
  bringBrothers(isStill: boolean): Promise<Moving>;
  /** The music of what is happening, for what the camera does not follow. */
  readonly score: Score | null;
  /** The swords are out: there is something else to hear. */
  readonly areFencing: boolean;
  /** What they do from now on, for whoever makes a film. */
  askBrothers(plan: Plan): void;
  /** What some films left on the map. */
  bringWinks(
    isStill: boolean,
    onArrival: () => void,
    boats: Pick<Life, 'boatsIn' | 'makeRoom'>,
  ): Moving;
  /** Who is on the road: cars wait for them. */
  onFoot(): readonly Walker[];
  /** How far on the road the cows by the river are, from 0 to 1. */
  cowsCross(): number;
  /** What only happens when it is dark. */
  bringNight(isStill: boolean): Promise<Moving>;
  /** Somebody comes only to see this one: it does not make them wait. Null when they have gone. */
  summon(secret: SecretId | null): void;
  move(elapsed: number): ReturnType<Letters['move']>;
}

const inTheSea = new Set<SecretId>(['whale', 'dolphins', 'octopus', 'nautilus']);
const isInTheSea = (secret: SecretId): secret is CreatureId => inTheSea.has(secret);
const atNight = new Set<SecretId>(['saucer', 'moon', 'lights', 'trasno']);
const isAtNight = (secret: SecretId): secret is NightGuestId | 'trasno' => atNight.has(secret);

const ofBrothers = new Set<SecretId>(['mauro', 'swords']);
const isOfBrothers = (secret: SecretId): secret is 'mauro' | 'swords' => ofBrothers.has(secret);

const still = { picture: false, shadows: false };
const everything = { picture: true, shadows: true };

/** What the map hides: things that answer when they are pressed, and that nobody announces. */
export function createSecrets({
  ground,
  tops,
  dust,
  calm,
  hearing,
  borja,
  isBorjaWanted,
  eye,
  isSeen,
  onSecret,
  filming,
  onFilm,
  prepare,
}: Options): Secrets {
  const toys = createToys(tops);
  let letters: Letters | null = null;
  let bikes: Bikes | null = null;
  let magpies: TwoMagpies | null = null;
  let creatures: SeaCreatures | null = null;
  let night: Night | null = null;
  let brothers: Brothers | null = null;
  let tractor: Tractor | null = null;
  /** Somebody who casts a shadow of the map has left their place, or has come back to it. */
  let hasMovedAway = false;
  const onShadow = () => {
    hasMovedAway = true;
  };
  let winks: ReturnType<typeof createWinks> | null = null;
  let called: SecretId | null = null;
  const stage = createStage();
  /**
   * Its music comes with it, so that it is here when somebody presses it. In a hand it comes when it is pressed, while the
   * camera goes there: whoever only looked at the map from above paid for four pieces that nobody heard.
   */
  const getReady = (secret: SecretId) => {
    const score = scoreOf[secret];
    if (score && !inHand()) void hearing()?.prepare(score);
  };
  /** What they say of these ones is also the beginning of their scene. */
  const tellAndPlay = (secret: SecretId, saying: number) => {
    onSecret(secret, saying);
    stage.begin(secret);
  };
  /** The ones that somebody has woken up. */
  const wokenIn: WhoIsIn = (seconds) => winks?.afloatIn(seconds) ?? [];
  /** The ones that are still on their way will know when they arrive. */
  function tellThem(): void {
    creatures?.summon(called && isInTheSea(called) ? called : null);
    night?.summon(called && isAtNight(called) ? called : null);
    winks?.summon(called && isWink(called) ? called : null);
    brothers?.summon(called && isOfBrothers(called) ? called : null);
  }
  return {
    find: (from, way) => toys.find(from, way),
    get score(): Score | null {
      const since = tractor?.since ?? null;
      return since === null ? stage.score : { id: 'eightyeight', since };
    },
    addToys(more) {
      toys.add(...more);
    },
    bringLetters(layer) {
      letters = createLetters({
        layer,
        ground,
        dust,
        calm,
        onPush(areAllDown) {
          onSecret('letters', areAllDown ? 1 : 0);
        },
        onBlow(at, strength) {
          hearing()?.answer('stone', at, strength);
        },
      });
      toys.add(...letters.toys);
    },
    bringCopita(copita) {
      const touch = () => {
        if (!calm) copita.jump();
        onSecret('copita', 0);
      };
      toys.add(roundToy(() => copita.group.position, 0.7, touch));
    },
    async bringCreatures(boatsIn, isStill) {
      creatures = createSeaCreatures(await loadModel('sea-life'), {
        boatsIn: (seconds) => [...boatsIn(seconds), ...wokenIn(seconds)],
        isSeen: ({ x, z }) => isSeen({ x, y: 1, z }),
        calm: isStill,
        onTouch: tellAndPlay,
        isTaken: () => filming() === 'galleon',
        onRise: getReady,
        onSound(sound, { x, z }) {
          hearing()?.once(sound, { x, y: 0, z }, sound === 'breath' ? 1 : 0.6);
        },
      });
      toys.add(...creatures.toys);
      tellThem();
      return creatures;
    },
    async bringToys(isStill) {
      const file = await loadModel('toys');
      bikes = createBikes(file, {
        isStill,
        eye,
        heightAt: (x, z) => ground.smoothAt(x, z),
        onTouch(saying) {
          onSecret('bikes', saying);
        },
        onSound: (what, at) => hearing()?.answer(what, at, what === 'takeOff' ? 0.8 : 1),
        onBegin: () => void hearing()?.prepare('saucer', 'beam'),
        onFilm,
      });
      magpies = createTwoMagpies(file, {
        isStill,
        borja,
        prepare,
        heightAt: (x, z) => ground.smoothAt(x, z),
        onSay(saying) {
          onSecret('two-magpies', saying);
        },
        onSound: (what, at) => hearing()?.answer(what, at, 0.6),
        onFilm,
      });
      tractor = createTractor(file, {
        isStill,
        onTouch(saying) {
          onSecret('tractor', saying);
        },
        onBegin: () => void hearing()?.prepare('eightyeight'),
        onShadow,
      });
      const all = [
        magpies,
        bikes,
        tractor,
        createRockingStone(file, {
          isStill,
          heightAt: (x, z) => ground.smoothAt(x, z),
          onTouch(saying) {
            onSecret('stone', saying);
          },
          onKnock: (at, strength) => hearing()?.answer('stone', at, strength),
        }),
      ];
      toys.add(...all.flatMap((one) => one.toys));
      return {
        objects: all.flatMap(({ objects }) => objects),
        paint(mood) {
          for (const one of all) one.paint(mood);
        },
        move(elapsed, seconds) {
          for (const one of all) one.move(elapsed, seconds);
        },
      };
    },
    async bringBrothers(isStill) {
      brothers = createBrothers(await loadModel('mauro'), {
        borja,
        eye,
        isSeen,
        isWanted: isBorjaWanted,
        isStill,
        onFound: tellAndPlay,
        onSound: (what, at, strength) => hearing()?.once(what, at, strength),
        onHurry(at) {
          dust.raise(at, 0.5);
        },
      });
      toys.add(...brothers.toys);
      tellThem();
      return brothers;
    },
    get areFencing() {
      return brothers?.areFencing ?? false;
    },
    askBrothers(plan) {
      brothers?.begin(plan);
    },
    bringWinks(isStill, onArrival, { boatsIn, makeRoom }) {
      winks = createWinks({
        toys,
        isStill,
        isSeen,
        eye,
        boatsIn,
        othersIn: wokenIn,
        onLeave(boatIn, haste) {
          makeRoom(haste);
          creatures?.makeWay((seconds) => [...boatIn(seconds), ...boatsIn(seconds)]);
        },
        onTouch: onSecret,
        onScene(wink) {
          stage.begin(wink);
        },
        onArrival(wink) {
          getReady(wink);
          onArrival();
        },
        onSound: (what, at, strength) => hearing()?.answer(what, at, strength),
        onBegin: (...sounds) => void hearing()?.prepare(...sounds),
        onDust(at, strength) {
          dust.raise(at, strength);
        },
        onShadow,
        onFilm,
      });
      tellThem();
      return winks;
    },
    onFoot: () => [
      ...(winks?.onFoot() ?? []),
      ...(bikes?.onTheRoad() ?? []),
      ...(magpies?.onTheRoad() ?? []),
      ...(tractor?.onTheRoad() ?? []),
    ],
    cowsCross: () => bikes?.cowsCross() ?? 0,
    async bringNight(isStill) {
      const [guests, cows] = await Promise.all([loadModel('night'), loadModel('herd')]);
      night = createNight(guests, cows, {
        isStill,
        eye,
        isSeen,
        heightAt: (x, z) => ground.smoothAt(x, z),
        onFound(who, saying) {
          onSecret(who, saying);
          // It has already crossed, and its music with it
          if (who !== 'moon') stage.begin(who);
        },
        onCome(who, isNow) {
          if (isNow) stage.begin(who);
          else getReady(who);
        },
        onSound: (what, at) => hearing()?.once(what, at, 0.9),
        onBegin: () => void hearing()?.prepare('saucer', 'beam'),
      });
      toys.add(...night.toys);
      tellThem();
      return night;
    },
    summon(secret) {
      stage.leave();
      if (secret) getReady(secret);
      called = secret;
      tellThem();
    },
    move(elapsed) {
      stage.move(elapsed);
      const moved = letters?.move(elapsed) ?? still;
      if (!hasMovedAway) return moved;
      hasMovedAway = false;
      return everything;
    },
  };
}
