import type { FestivalId, PlaceId } from '@bpaz/contracts';
import type { Group, Object3D, Scene, Vector3 } from 'three';

import type { Point3 } from '../../domain/camera.ts';
import type { HeightMap } from '../../domain/height-map.ts';
import { galicianTime } from '../../domain/hours.ts';
import type { Buoy } from '../../domain/life/buoys.ts';
import { isFiesta } from '../../domain/life/fiesta.ts';
import type { MomentId } from '../../domain/soundscape.ts';
import { dayFor, dayOfTheYear, festivalOn } from '../../domain/year.ts';
import type { Lookout } from '../camera/lookout.ts';
import { createFestival } from '../festivals/create-festival.ts';
import { createFields, type Fields } from '../land/fields.ts';
import { loadModel } from '../land/load-layer.ts';
import type { Many } from '../land/many.ts';
import type { Hours, SkyNow } from '../sky/hours.ts';
import type { Mood } from '../sky/moods.ts';
import { createAtTheDoor, type Neighbour } from './at-the-door.ts';
import { createBuoys } from './buoys.ts';
import { createLife, type Life } from './create-life.ts';
import { createCrowd } from './crowd.ts';
import { whoWelds } from './father.ts';
import { createFootball, type Football } from './football.ts';
import { createHerd } from './herd.ts';
import { createLightsOfTheHorreo } from './lights-of-the-horreo.ts';
import { cowAtTheDoor } from './milker.ts';
import { whoCutsHair } from './mother.ts';
import type { Moving } from './moving.ts';
import { mrMars } from './mr-mars.ts';
import { createNeighbours } from './neighbours.ts';
import { loadRoutes } from './routes.ts';
import { whoDoesSums } from './sitter.ts';
import { createStageLights } from './stage-lights.ts';
import type { Toy } from './toys.ts';
import type { Walker } from './traffic.ts';

/** When each time of the year looks its best. */
const bestHour: Readonly<Record<FestivalId, number>> = {
  carnival: 12.5,
  'san-juan': 23.4,
  corn: 19.5,
  'grape-harvest': 11,
  samain: 20.5,
  magosto: 19.5,
  christmas: 21,
};

interface Options {
  readonly scene: Scene;
  readonly ground: HeightMap;
  readonly hours: Hours;
  readonly buoys: readonly Buoy[];
  readonly calm: boolean;
  /** From where the visitor looks. */
  readonly eye: () => Vector3;
  readonly isInPicture: Lookout['sees'];
  /** Too slow to show anything that moves. */
  readonly isHopeless: () => boolean;
  readonly bringCreatures: (boatsIn: Life['boatsIn'], isStill: boolean) => Promise<Moving>;
  readonly bringToys: (isStill: boolean) => Promise<Moving>;
  readonly bringBrothers: (isStill: boolean) => Promise<Moving>;
  readonly bringWinks: (
    isStill: boolean,
    onArrival: () => void,
    boats: Pick<Life, 'boatsIn' | 'makeRoom'>,
  ) => Moving;
  readonly bringNight: (isStill: boolean) => Promise<Moving>;
  /** Whether somebody has come to see the band: then it plays, whatever night it is. */
  readonly isBandWanted: () => boolean;
  /** Who answers when they are pressed. */
  readonly onToys: (toys: readonly Toy[]) => void;
  /** Somebody has pressed a neighbour, and this is where the map tells who they are. */
  readonly onNeighbour: (opens: PlaceId | undefined) => void;
  /** Something sounds once, at a place of the map. */
  readonly onSound: (what: MomentId, at: Point3, strength: number) => void;
  /** Who is on the road without a car. */
  readonly onFoot: () => readonly Walker[];
  /** How far on the road the cows by the river are, from 0 to 1. */
  readonly cowsCross: () => number;
  /** Makes the shaders of what is about to come. */
  readonly prepare: (objects: readonly Object3D[]) => Promise<unknown>;
  /** Changes where the copies of something of the map are. */
  readonly changeMany: Many['change'];
  /** Somebody with joints: from here on they are drawn with everybody else. */
  readonly join: (somebody: Object3D) => void;
  /** Something has come or gone: the light, the shadows and the picture are old. */
  readonly onArrival: () => void;
}

/** Layers that somebody lives on. */
export interface Homes {
  readonly vines: Group | null;
  readonly turbines: Group | null;
}

export interface Inhabitants {
  /** What is on the map today, or on the day that somebody has asked for. */
  readonly festival: FestivalId | null;
  /** The articles, once they are on the water. */
  readonly afloat: readonly Buoy[];
  /** The band is on the stage. */
  readonly isPlaying: boolean;
  /** The map is complete, and there is ground to stand on. */
  come(homes: Homes): void;
  /** To the day of a festival, at its best hour. With null, back to the day that it is and to the sky that there was. */
  goToDay(festival: FestivalId | null): void;
  paint(mood: Mood): void;
  move(elapsed: number, seconds: number): void;
  /** The same as in `Moving`. */
  look(): void;
  /** The corn is on its way from one season to another. */
  readonly isGrowing: boolean;
  /** How loud the people of the nearest stadium are, from 0 to 1. */
  readonly cheers: number;
  leave(): void;
}

/**
 * Who lives on the map: the articles afloat, the fields, the festival of the day and everything that
 * moves on its own. They come when the last layer is here, each one by itself, and the map is still a
 * map without any of them.
 */
export function createInhabitants({
  scene,
  ground,
  hours,
  buoys,
  calm,
  eye,
  isInPicture,
  isHopeless,
  bringCreatures,
  bringToys,
  bringBrothers,
  bringWinks,
  bringNight,
  isBandWanted,
  onToys,
  onNeighbour,
  onSound,
  onFoot,
  cowsCross,
  prepare,
  changeMany,
  join,
  onArrival,
}: Options): Inhabitants {
  const { day } = galicianTime(new Date());
  const today = festivalOn(day);
  const festivals = new Map<FestivalId, Promise<Moving>>();
  let sea: Moving | null = null;
  let fields: Fields | null = null;
  let cows: Moving | null = null;
  let life: Life | null = null;
  let creatures: Moving | null = null;
  let toys: Moving | null = null;
  let brothers: Moving | null = null;
  let neighbours: Moving | null = null;
  let crowd: Moving | null = null;
  let stageLights: Moving | null = null;
  let atTheirDoor: readonly Neighbour[] = [];
  let winks: Moving | null = null;
  let night: Moving | null = null;
  let horreo: Moving | null = null;
  let football: Football | null = null;
  let celebrated: Moving | null = null;
  let celebrating: FestivalId | null = null;
  /** The one that somebody wants to see, whatever day it is. */
  let asked: FestivalId | null = null;
  /** The sky that the visitor had before the first festival. */
  let before: SkyNow['chosen'] = { hour: null, weather: null };
  /** What grows on the map: the vines are in it. */
  let nature: Group | null = null;
  let isTime = false;
  let hasLeft = false;

  /** Nobody is missed: whoever does not arrive leaves a line for who looks for the reason. */
  async function bring(who: string, arrive: () => Promise<void>): Promise<void> {
    try {
      await arrive();
      if (!hasLeft) onArrival();
    } catch (error) {
      console.warn(`The map goes on without ${who}`, error);
    }
  }

  /** Nobody comes before their shaders are made, or the first drawing would stop to wait for them. */
  async function ready<One extends Moving>(coming: Promise<One>): Promise<One> {
    const one = await coming;
    await prepare(one.objects);
    return one;
  }

  function settle(one: Moving): void {
    if (hasLeft) return;
    one.paint(hours.mood);
    for (const object of one.objects) scene.add(object);
  }

  const boatsIn: Life['boatsIn'] = (seconds) => life?.boatsIn(seconds) ?? [];
  const everybody = () => [
    sea,
    fields,
    cows,
    life,
    creatures,
    toys,
    brothers,
    neighbours,
    crowd,
    stageLights,
    ...atTheirDoor,
    winks,
    night,
    horreo,
    football,
    celebrated,
  ];
  // If it rains, it is called off, whoever has come
  const isPlaying = () =>
    hours.mood.rain < 0.6 && (isBandWanted() || isFiesta(hours.hour, hours.day));
  const dayOnTheMap = () => dayOfTheYear(asked ? dayFor(asked, day) : day);

  async function celebrate(): Promise<void> {
    const id = asked ?? today;
    if (id === celebrating) return;
    celebrating = id;
    for (const object of celebrated?.objects ?? []) scene.remove(object);
    celebrated = null;
    onArrival();
    if (!id) return;
    await bring(id, async () => {
      const coming = festivals.get(id) ?? ready(createFestival(id, ground, nature));
      festivals.set(id, coming);
      try {
        const next = await coming;
        // Somebody may have asked for another one meanwhile
        if (id !== celebrating) return;
        celebrated = next;
        settle(next);
      } catch (error) {
        festivals.delete(id);
        celebrating = null;
        throw error;
      }
    });
  }

  return {
    get festival() {
      return celebrating;
    },
    get afloat() {
      return sea ? buoys : [];
    },
    get isPlaying() {
      return crowd !== null && isPlaying();
    },
    get isGrowing() {
      return fields?.isGrowing ?? false;
    },
    get cheers() {
      return football?.noise ?? 0;
    },
    come({ vines, turbines }) {
      isTime = true;
      nature = vines;
      const isStill = calm || isHopeless();
      // The articles are content: they are there also when nothing moves
      void bring('its buoys', async () => {
        sea = await ready(createBuoys(buoys, isStill));
        settle(sea);
      });
      void bring('its crops', async () => {
        fields = await ready(
          createFields({ nature: vines, calm: isStill, eye, change: changeMany }),
        );
        fields.goTo(dayOnTheMap());
        settle(fields);
      });
      void bring('its cows', async () => {
        cows = await ready(
          loadModel('herd').then((file) =>
            createHerd(file, {
              eye,
              isStill,
              crossing: cowsCross,
              heightAt: (x, z) => ground.smoothAt(x, z),
            }),
          ),
        );
        settle(cows);
      });
      void bring('what lives in the sea', async () => {
        creatures = await ready(bringCreatures(boatsIn, isStill));
        settle(creatures);
      });
      void bring('its toys', async () => {
        toys = await ready(bringToys(isStill));
        settle(toys);
      });
      winks = bringWinks(isStill, onArrival, {
        boatsIn,
        makeRoom: (haste) => life?.makeRoom(haste),
      });
      settle(winks);
      const around = {
        eye,
        hour: () => hours.hour,
        isStill,
        join,
        onArrival,
        onTouch: onNeighbour,
      };
      atTheirDoor = [
        createAtTheDoor(whoDoesSums, around),
        createAtTheDoor(cowAtTheDoor, around),
        createAtTheDoor(mrMars, around),
        createAtTheDoor(whoWelds, around),
        createAtTheDoor(whoCutsHair, around),
      ];
      for (const one of atTheirDoor) {
        settle(one);
        onToys(one.toys);
      }
      horreo = createLightsOfTheHorreo({
        eye,
        isStill,
        onLit: (at) => {
          onSound('glass', at, 0.22);
        },
      });
      settle(horreo);
      void bring('his brother', async () => {
        brothers = await ready(bringBrothers(isStill));
        settle(brothers);
        for (const object of brothers.objects) join(object);
      });
      void bring('its neighbours', async () => {
        neighbours = await ready(
          loadModel('neighbours').then((file) => createNeighbours(file, isStill)),
        );
        settle(neighbours);
      });
      void bring('its two matches', async () => {
        football = await ready(
          Promise.resolve(
            createFootball({
              eye,
              isStill,
              isInPicture,
              onSound: (what, at, strength) => {
                onSound(what === 'kick' ? 'ball' : what, at, strength);
              },
            }),
          ),
        );
        settle(football);
      });
      // Who walks and who drives go by the same file
      const routes = loadRoutes();
      void bring('its people', async () => {
        crowd = await ready(
          Promise.all([loadModel('crowd'), routes]).then(([file, { people }]) =>
            createCrowd(file, people, { eye, isStill, isPlaying, isInPicture }),
          ),
        );
        settle(crowd);
      });
      void celebrate();
      // Who cannot draw it does without. Who only asks for less movement may go to see one of them
      if (calm || !isStill) {
        void bring('what happens at night', async () => {
          night = await ready(bringNight(isStill));
          settle(night);
        });
      }
      if (isStill) return;
      void bring('the lights of the stage', async () => {
        stageLights = await ready(Promise.resolve(createStageLights(isPlaying, eye)));
        settle(stageLights);
      });
      void bring('its traffic', async () => {
        life = await ready(
          createLife({
            routes,
            turbines,
            onFoot,
            hour: () => hours.hour,
            isInPicture,
            onHorn: (at) => {
              onSound('horn', at, 0.8);
            },
          }),
        );
        settle(life);
      });
    },
    goToDay(festival) {
      if (festival === asked) return;
      if (asked === null) before = hours.sky?.chosen ?? before;
      asked = festival;
      hours.choose(
        festival
          ? { hour: bestHour[festival], weather: 'clear', day: dayFor(festival, day) }
          : { ...before, day: null },
      );
      fields?.goTo(dayOnTheMap());
      if (isTime) void celebrate();
    },
    paint(mood) {
      for (const one of everybody()) one?.paint(mood);
    },
    move(elapsed, seconds) {
      for (const one of everybody()) one?.move(elapsed, seconds);
    },
    look() {
      for (const one of everybody()) one?.look?.();
    },
    leave() {
      hasLeft = true;
    },
  };
}
