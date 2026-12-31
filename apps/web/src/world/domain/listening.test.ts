import { type PlaceId, placeIds, type SecretId, secretIds } from '@bpaz/contracts';
import { type CameraView, overview, placesOnMap, secretViews } from '@bpaz/map-data';
import { describe, expect, it } from 'vitest';

import { cameraPosition, type Point3 } from './camera.ts';
import { stadiums } from './life/stadiums.ts';
import {
  earOf,
  gone,
  hearMusic,
  hearOnce,
  type Listener,
  listenFrom,
  nearness,
  type SoundOfNow,
  throughTheDoor,
} from './listening.ts';
import { howLoud, type MomentId, type SoundId, soundIds, turned } from './soundscape.ts';
import { sceneOf, scoreOf } from './stage.ts';

const calmDay: SoundOfNow = {
  night: 0,
  rain: 0,
  wind: 0.1,
  festival: null,
  band: false,
  arc: null,
  scenes: [],
  // As loud as a match with nothing to shout about
  cheers: 0.35,
};
const works: SoundOfNow = { ...calmDay, arc: 1 };
const night: SoundOfNow = { ...calmDay, night: 1, band: true };
const storm: SoundOfNow = { ...calmDay, rain: 1, wind: 1 };

const right = { x: 1, z: 0 };
const earFrom = (view: CameraView, isTall = false): Listener => ({
  ...earOf(cameraPosition(view), view, isTall),
  right,
  looks: view,
});
/** Who looks at a point from so many metres, as the ear counts them. */
const lookingAt = (looks: Point3, from: number): Listener => ({
  ...looks,
  y: looks.y + from,
  right,
  looks,
});
const lighthouse = earFrom(placesOnMap.lighthouse.wide);
const square = earFrom(placesOnMap.borja.wide);
const shapes = ['wide', 'tall'] as const;
/** The ear of whoever goes to a place, with a computer and with a phone. */
const earsIn = (place: PlaceId) =>
  shapes.map((shape) => earFrom(placesOnMap[place][shape], shape === 'tall'));

/** The ear of whoever goes from one view to another, step by step. */
const walkBetween = (from: CameraView, to: CameraView, steps: number): readonly Listener[] =>
  Array.from({ length: steps }, (_, step) => {
    const on = (part: keyof CameraView) =>
      from[part] + ((to[part] - from[part]) * step) / (steps - 1);
    const [x, y, z] = [on('x'), on('y'), on('z')];
    const [distance, azimuth, elevation] = [on('distance'), on('azimuth'), on('elevation')];
    return earFrom({ x, y, z, distance, azimuth, elevation });
  });

const seaAt = (place: PlaceId) => earsIn(place).map((ear) => listenFrom(ear, works).sea.volume);
const air = new Set<SoundId>(['wind', 'rain', 'sea', 'birds', 'crickets', 'gulls']);
const voices = soundIds.filter((id) => !air.has(id));
/** What is heard besides the air, from the loudest to the softest. */
const voicesFrom = (listener: Listener, now: SoundOfNow) => {
  const heard = listenFrom(listener, now);
  return voices
    .map((id) => ({ id, volume: heard[id].volume }))
    .filter(({ volume }) => volume > 0.01)
    .toSorted((one, other) => other.volume - one.volume);
};
const decibels = (volume: number) => 20 * Math.log10(volume);

describe('what is heard on the map (SND-01)', () => {
  it('is the sea at the lighthouse, and the fountain in the square', () => {
    const heard = listenFrom(lighthouse, calmDay);
    expect(heard.sea.volume).toBeGreaterThan(Math.max(...voices.map((id) => heard[id].volume)));
    expect(voicesFrom(square, calmDay)[0]?.id).toBe('fountain');
  });

  // It was asked how high the ear was, that is never so high, and the whole map was in silence
  it('is the sea round the whole country, for who looks at all of it', () => {
    for (const shape of shapes) {
      const heard = listenFrom(earFrom(overview[shape], shape === 'tall'), calmDay);
      const { sea, ...rest } = heard;
      expect(decibels(sea.volume)).toBeGreaterThan(-8);
      expect(Math.max(...Object.values(rest).map(({ volume }) => volume))).toBeLessThan(sea.volume);
    }
  });

  it('comes from its side', () => {
    const inTheMiddle = lookingAt({ x: -28, y: 5, z: 4 }, 6);
    expect(listenFrom(inTheMiddle, calmDay).sea.side).toBeLessThan(-0.2);
  });

  it('has birds by day and crickets by night, and none of them in the rain', () => {
    const [day, dark, wet] = [calmDay, night, storm].map((now) => listenFrom(square, now));
    expect([day?.birds.volume !== 0, day?.crickets.volume]).toEqual([true, 0]);
    expect([dark?.birds.volume, dark?.crickets.volume !== 0]).toEqual([0, true]);
    expect([wet?.birds.volume, wet?.crickets.volume]).toEqual([0, 0]);
    expect(wet?.rain.volume).toBe(1);
  });

  it('has fire and cowbells only on their nights', () => {
    const beach = lookingAt({ x: 35, y: 2, z: -76 }, 5);
    expect(listenFrom(beach, calmDay).fire.volume).toBe(0);
    expect(listenFrom(beach, { ...night, festival: 'san-juan' }).fire.volume).toBeGreaterThan(0.2);
    expect(
      listenFrom(square, { ...calmDay, festival: 'carnival' }).cowbells.volume,
    ).toBeGreaterThan(0.2);
  });

  it('is a number, and never over the top, wherever one is and whatever happens', () => {
    const wild: SoundOfNow = {
      band: true,
      night: 0.6,
      rain: 1,
      wind: 1,
      festival: 'san-juan',
      arc: 1,
      scenes: [sceneOf('swords')],
      cheers: 1,
    };
    const everywhere = [...placeIds.flatMap(earsIn), lookingAt({ x: -160, y: 0, z: 40 }, 6)];
    const volumes = everywhere.flatMap((listener) =>
      [works, night, wild].flatMap((now) =>
        Object.values(listenFrom(listener, now)).map(({ volume }) => volume),
      ),
    );
    expect(volumes.every((volume) => volume >= 0 && volume <= 1)).toBe(true);
  });
});

describe('each place sounds like itself (SND-04)', () => {
  it.each<[PlaceId, SoundId, SoundOfNow]>([
    ['borja', 'fountain', works],
    ['harbour', 'harbour', works],
    ['house', 'cows', works],
    ['hairdressers', 'salon', works],
    ['farm', 'welding', works],
    ['horreo', 'cows', works],
    ['cornfield', 'cows', works],
    ['meadow', 'cows', works],
    ['mill', 'mill', works],
    ['fiesta', 'party', night],
    ['ordes', 'people', works],
    ['alameda', 'people', works],
    ['murals', 'traffic', works],
    ['workshop', 'workshop', works],
    ['lp45', 'club', night],
    ['santiago', 'bagpipe', works],
    ['plexus', 'people', works],
    ['inditex', 'traffic', works],
    ['arteixo', 'traffic', works],
    ['coruna', 'people', works],
    ['riazor', 'stadium', works],
    ['san-anton', 'harbour', works],
    ['cuvi', 'people', works],
    ['teleco', 'people', works],
    ['rande', 'traffic', works],
    ['furancho', 'furancho', works],
    ['terraces', 'harbour', works],
    ['antenna', 'antenna', works],
    ['mr-mars', 'antenna', works],
  ])('%s is heard by its %s, also on a phone', (place, sound, now) => {
    for (const listener of earsIn(place)) expect(voicesFrom(listener, now)[0]?.id).toBe(sound);
  });

  it('both stadiums are heard by their people, louder when there is a goal (LIF-18)', () => {
    for (const { at: grass } of stadiums) {
      const over = lookingAt(grass, 7);
      const [quiet = 0, goal = 0] = [0.2, 1].map(
        (cheers) => listenFrom(over, { ...works, cheers }).stadium.volume,
      );
      expect(voicesFrom(over, works)[0]?.id).toBe('stadium');
      expect(goal).toBeGreaterThan(quiet * 1.05);
    }
  });

  it('and Vigo by its tree, at Christmas', () => {
    for (const listener of earsIn('vigo'))
      expect(voicesFrom(listener, { ...night, festival: 'christmas' })[0]?.id).toBe('christmas');
  });

  it('and LP45 is muffled from the street, and whole for who is at its door (SND-06)', () => {
    for (const atTheDoor of earsIn('lp45'))
      expect(throughTheDoor(listenFrom(atTheDoor, night).club.volume)).toBeGreaterThan(9000);
    expect(throughTheDoor(0.1)).toBeLessThan(800);
    expect(throughTheDoor(0)).toBeGreaterThan(300);
  });

  it('has the sea on the coast, and not in a village of the interior', () => {
    const inland = ['frades', 'farm', 'house', 'ordes', 'santiago', 'antenna'] as const;
    expect(Math.max(...inland.flatMap(seaAt))).toBeLessThan(0.06);
    const coast = ['lighthouse', 'tower', 'cies'] as const;
    expect(Math.min(...coast.flatMap(seaAt))).toBeGreaterThan(0.4);
  });

  it('is only welded while there is light in the arc, and the rest does not come and go with it', () => {
    const roof = earFrom(placesOnMap.farm.wide);
    const [looks, welds] = [0, 1].map((arc) => listenFrom(roof, { ...works, arc }));
    expect(looks?.welding.volume).toBe(0);
    expect(welds?.welding.volume).toBeGreaterThan(0.5);
    for (const id of soundIds.filter((one) => one !== 'welding'))
      expect(looks?.[id].volume).toBe(welds?.[id].volume);
  });
});

/** Where a place is heard from, by who looks at it. */
const everyEar = placeIds.flatMap((place) => earsIn(place).map((ear) => ({ place, ear })));
/** From which places something is heard, and not only guessed: more than a tenth of it. */
const placesThatHear = (heard: (ear: Listener) => number) => [
  ...new Set(everyEar.filter(({ ear }) => heard(ear) > 0.1).map(({ place }) => place)),
];

/** What is always there without having anything to say. */
const murmurs = new Set<SoundId>(['harbour', 'shipyard', 'traffic', 'people']);
/** How much over the second one the first one is, in decibels, when it has something to say. */
const leadOf = (ear: Listener, now: SoundOfNow): readonly number[] => {
  const [front, behind] = voicesFrom(ear, now);
  // A street and who talks in it are the same thing
  if (!front || !behind || front.volume <= 0.3 || murmurs.has(front.id)) return [];
  return [decibels(front.volume / behind.volume)];
};

describe('one rule for everything that sounds (SND-14)', () => {
  it('is whole in its place, a quarter at twice as far, and nothing at three times', () => {
    expect([0, 1, 2, gone, 9].map((times) => nearness(times * 7, 7))).toEqual([1, 1, 0.25, 0, 0]);
    const steps = Array.from({ length: 40 }, (_, step) => nearness(step, 10));
    expect(steps.every((near, step) => near <= (steps[step - 1] ?? 1))).toBe(true);
  });

  it('leaves one in front and at most another one behind it', () => {
    for (const now of [works, night]) {
      expect(Math.max(...everyEar.map(({ ear }) => voicesFrom(ear, now).length))).toBe(2);
      // Who has something to say is alone
      expect(Math.min(...everyEar.flatMap(({ ear }) => leadOf(ear, now)))).toBeGreaterThan(14);
    }
  });

  it('gives way little by little, and two at the same time are never more than one', () => {
    const walks: readonly (readonly [PlaceId, PlaceId])[] = [
      ['fiesta', 'horreo'],
      ['lp45', 'hairdressers'],
      ['santiago', 'plexus'],
      ['mill', 'cornfield'],
      ['lighthouse', 'harbour'],
      ['vigo', 'teleco'],
    ];
    for (const [from, to] of walks) {
      const steps = walkBetween(placesOnMap[from].wide, placesOnMap[to].wide, 300).map((ear) =>
        listenFrom(ear, night),
      );
      for (const [step, heard] of steps.entries()) {
        expect(voices.reduce((sum, id) => sum + heard[id].volume, 0)).toBeLessThanOrEqual(1.0001);
        for (const id of voices)
          expect(Math.abs(heard[id].volume - (steps[step - 1] ?? heard)[id].volume)).toBeLessThan(
            0.1,
          );
      }
    }
  });

  it('is the swords or the music of LP45, but never both (SND-06)', () => {
    const duelling = { ...night, scenes: [sceneOf('swords')] };
    const walk = walkBetween(secretViews.swords.wide, placesOnMap.lp45.wide, 21).map((ear) => ({
      clash: hearOnce(ear, duelling, 'clash', secretViews.swords.wide).volume,
      music: listenFrom(ear, duelling).club.volume,
    }));
    for (const { clash, music } of walk) expect(Math.min(clash, music)).toBeLessThan(0.1);
    expect(walk[0]?.clash).toBeGreaterThan(0.9);
    expect(walk.at(-1)?.music).toBeGreaterThan(0.9);
  });

  // The swords of Frades were heard in twelve places, the steps of the hórreo in twenty-six and the roar in all of them
  it.each<[MomentId, SecretId, readonly PlaceId[]]>([
    ['clash', 'swords', ['farm', 'brother']],
    ['step', 'granary', []],
    ['shoot', 'granary', []],
    ['roar', 'dinoseto', ['vigo', 'teleco']],
    ['kick', 'crane', []],
    ['stone', 'torc', ['harbour', 'hillfort']],
    ['outboards', 'speedboat', ['cies']],
  ])('%s is only heard where it happens', (moment, secret, places) => {
    const at = secretViews[secret].wide;
    expect(placesThatHear((ear) => hearOnce(ear, night, moment, at).volume)).toEqual(places);
    expect(hearOnce(earFrom(at), night, moment, at).volume).toBeGreaterThan(0.9);
  });

  it('and so is the music of each scene: it stays there when whoever pressed it goes on', () => {
    for (const secret of secretIds) {
      const id = scoreOf[secret];
      if (!id) continue;
      const scene = sceneOf(secret);
      const now = { ...night, scenes: [scene] };
      const musicAt = (ear: Listener) =>
        hearMusic(ear, now, [{ id, since: 1, from: [scene] }])?.volume ?? 0;
      const { wide, tall } = secretViews[secret];
      expect(musicAt(earFrom(wide))).toBeGreaterThan(0.9);
      expect(musicAt(earFrom(tall, true))).toBeGreaterThan(0.6);
      /** How much of it is heard in the places that are farther than this. */
      const mostFrom = (metres: number) =>
        Math.max(
          0,
          ...everyEar
            .filter(({ place }) => {
              const there = placesOnMap[place].wide;
              return Math.hypot(there.x - wide.x, there.y - wide.y, there.z - wide.z) > metres;
            })
            .map(({ ear }) => musicAt(ear)),
        );
      expect(mostFrom(scene.whole * 2)).toBeLessThan(0.26);
      expect(mostFrom(scene.whole * gone)).toBe(0);
    }
  });

  it('is the orchestra for who looks at the orchestra, with a scene going on next to it', () => {
    const from = [sceneOf('granary')];
    const marching = { ...night, scenes: from };
    const march = [{ id: 'march', since: 3, from } as const];
    for (const isTall of [false, true]) {
      const shape = isTall ? 'tall' : 'wide';
      const [party, meadow] = [placesOnMap.fiesta, secretViews.granary].map((views) =>
        earFrom(views[shape], isTall),
      );
      if (!party || !meadow) throw new Error('Both are on the map');
      expect(listenFrom(party, marching).party.volume).toBeGreaterThan(0.9);
      expect(hearMusic(party, marching, march)?.volume ?? 0).toBeLessThan(0.03);
      expect(hearOnce(party, marching, 'step', secretViews.granary.wide).volume).toBeLessThan(0.03);
      expect(hearMusic(meadow, marching, march)?.volume).toBeGreaterThan(0.8);
      expect(listenFrom(meadow, marching).party.volume).toBeLessThan(0.1);
    }
  });

  it('plays only the nearest of two scenes, and the one of the camera before any other', () => {
    const scores = (['torc', 'swords'] as const).map((secret) => ({
      id: scoreOf[secret] ?? 'chase',
      since: 1,
      from: [sceneOf(secret)],
    }));
    const now = { ...calmDay, scenes: scores.flatMap(({ from }) => from) };
    const heardAt = (view: CameraView) => hearMusic(earFrom(view), now, scores)?.score.id;
    expect(heardAt(secretViews.torc.wide)).toBe('chase');
    expect(heardAt(secretViews.swords.wide)).toBe('duel');
    expect(heardAt(placesOnMap.coruna.wide)).toBeUndefined();
    const film = { id: 'ride', since: 1, from: null } as const;
    expect(hearMusic(square, now, [film])).toEqual({ score: film, volume: 1 });
  });

  it('is of everybody when it is in the sky, whatever they are looking at', () => {
    for (const moment of ['firework', 'thunder'] as const)
      expect(hearOnce(square, works, moment, { ...square.looks, y: 30 }).volume).toBe(1);
  });
});

/** What comes out in a place, in LUFS, before the hand of whoever listens. */
const outOf = (listener: Listener, now: SoundOfNow) => {
  const heard = listenFrom(listener, now);
  const power = soundIds.reduce(
    (sum, id) => sum + (heard[id].volume * turned(id) * 10 ** (howLoud[id] / 20)) ** 2,
    0,
  );
  return 10 * Math.log10(power);
};

describe('how loud the map is wherever one is (SND-13)', () => {
  it('is a normal tone in every place, by day, at night and in a storm, and nothing turns it up', () => {
    for (const { ear } of everyEar)
      for (const now of [works, night, storm]) {
        expect(outOf(ear, now)).toBeGreaterThan(-38);
        expect(outOf(ear, now)).toBeLessThan(-23);
      }
  });

  it('goes down when one goes up: from high above there is only the sea and the wind', () => {
    const [street, roofs, clouds] = [2, 20, 90].map((from) =>
      outOf(lookingAt(square.looks, from), works),
    );
    expect(street).toBeGreaterThan(roofs ?? 0);
    expect(clouds).toBeLessThan(-33);
  });
});
