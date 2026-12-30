import { type PlaceId, placeIds } from '@bpaz/contracts';
import { type CameraView, placesOnMap, secretViews } from '@bpaz/map-data';
import { describe, expect, it } from 'vitest';

import { cameraPosition } from './camera.ts';
import { stadiums } from './life/stadiums.ts';
import {
  earOf,
  hearOnce,
  howLoud,
  type Listener,
  listenFrom,
  normalTone,
  throughTheDoor,
  type SoundId,
  soundIds,
  type SoundOfNow,
} from './soundscape.ts';

const calmDay: SoundOfNow = {
  night: 0,
  rain: 0,
  wind: 0.1,
  mist: 0,
  festival: null,
  band: false,
  arc: 0,
  duel: false,
  // As loud as a match with nothing to shout about
  cheers: 0.35,
};
const facingNorth = { right: { x: 1, z: 0 } };
const lighthouse: Listener = { x: -50, y: 9, z: 20, ...facingNorth };
const square: Listener = { x: 38, y: 7, z: 6, ...facingNorth };
const earFrom = (view: CameraView) => earOf(cameraPosition(view), view);
const loudest = (listener: Listener, now: SoundOfNow) => {
  const heard = listenFrom(listener, now);
  return soundIds.toSorted((one, other) => heard[other].volume - heard[one].volume)[0];
};

const seaAt = (place: PlaceId): number => {
  const view = placesOnMap[place].wide;
  return listenFrom({ ...earOf(cameraPosition(view), view), ...facingNorth }, calmDay).sea.volume;
};

const weldingFrom = (place: PlaceId) => {
  const view = placesOnMap[place].wide;
  const listener = { ...earOf(cameraPosition(view), view), ...facingNorth };
  return listenFrom(listener, { ...calmDay, arc: 1 }).welding.volume;
};

describe('what is heard on the map (SND-01)', () => {
  it('is the sea at the lighthouse, and the fountain in the square', () => {
    expect(loudest(lighthouse, calmDay)).toBe('sea');
    expect(loudest(square, calmDay)).toBe('fountain');
  });

  it('gets closer when somebody comes closer', () => {
    const far = { ...lighthouse, y: 60, z: 60 };
    expect(listenFrom(lighthouse, calmDay).sea.volume).toBeGreaterThan(
      listenFrom(far, calmDay).sea.volume * 2,
    );
  });

  it('is the swords or the music of LP45, but never both (SND-06)', () => {
    const [meadow, club] = [earFrom(secretViews.swords.wide), earFrom(placesOnMap.lp45.wide)];
    const walk = Array.from({ length: 21 }, (_, step) => {
      const on = (axis: 'x' | 'y' | 'z') =>
        meadow[axis] + (club[axis] - meadow[axis]) * (step / 20);
      const listener = { x: on('x'), y: on('y'), z: on('z'), ...facingNorth };
      return {
        clash: hearOnce(listener, 'clash', { x: 32.8, y: 5.6, z: -6.9 }).volume,
        music: listenFrom(listener, { ...calmDay, night: 1, duel: true }).club.volume,
        alone: listenFrom(listener, { ...calmDay, night: 1 }).club.volume,
      };
    });
    for (const { clash, music } of walk) expect(Math.min(clash, music)).toBeLessThan(0.02);
    expect(walk[0]?.clash).toBeGreaterThan(0.5);
    expect(walk.at(-1)?.music).toBeCloseTo(walk.at(-1)?.alone ?? 0);
    expect(walk.at(-1)?.music).toBeGreaterThan(0.2);
  });

  it('comes from its side', () => {
    const { sea } = listenFrom({ ...square, x: -20, z: 0 }, calmDay);
    expect(sea.side).toBeLessThan(-0.2);
  });

  it('has birds by day and crickets by night, and none of them in the rain', () => {
    const day = listenFrom(square, calmDay);
    const night = listenFrom(square, { ...calmDay, night: 1 });
    const storm = listenFrom(square, { ...calmDay, rain: 1, wind: 1 });
    expect([day.birds.volume > 0, day.crickets.volume]).toEqual([true, 0]);
    expect([night.birds.volume, night.crickets.volume > 0]).toEqual([0, true]);
    expect([storm.birds.volume, storm.crickets.volume]).toEqual([0, 0]);
    expect(storm.rain.volume).toBe(1);
  });

  it('has a foghorn only when there is fog', () => {
    expect(listenFrom(lighthouse, calmDay).foghorn.volume).toBe(0);
    expect(listenFrom(lighthouse, { ...calmDay, mist: 0.72 }).foghorn.volume).toBeGreaterThan(0.4);
  });

  it('has fire and cowbells only on their nights', () => {
    const beach: Listener = { x: 35, y: 3, z: -74, ...facingNorth };
    expect(listenFrom(beach, calmDay).fire.volume).toBe(0);
    expect(listenFrom(beach, { ...calmDay, festival: 'san-juan' }).fire.volume).toBeGreaterThan(
      0.2,
    );
    expect(
      listenFrom(square, { ...calmDay, festival: 'carnival' }).cowbells.volume,
    ).toBeGreaterThan(0.2);
  });

  it('never goes over the top', () => {
    const wild: SoundOfNow = {
      band: true,
      night: 1,
      rain: 1,
      wind: 1,
      mist: 1,
      festival: 'san-juan',
      arc: 1,
      duel: true,
      cheers: 0,
    };
    const volumes = [lighthouse, square].flatMap((who) =>
      Object.values(listenFrom(who, wild)).map(({ volume }) => volume),
    );
    expect(Math.max(...volumes)).toBeLessThanOrEqual(1);
  });

  describe('each place sounds like itself (SND-04)', () => {
    /** The weather is everywhere: what is asked is which place it is. */
    const everywhere = new Set<SoundId>(['wind', 'rain', 'sea', 'birds', 'crickets', 'gulls']);
    const heardFrom = (place: PlaceId, now: SoundOfNow, isTall = false) => {
      const view = placesOnMap[place][isTall ? 'tall' : 'wide'];
      const listener = { ...earOf(cameraPosition(view), view, isTall), ...facingNorth };
      const heard = listenFrom(listener, now);
      const own = soundIds.filter((id) => !everywhere.has(id) && heard[id].volume > 0.05);
      return own.toSorted((one, other) => heard[other].volume - heard[one].volume);
    };
    const works = { ...calmDay, arc: 1 };
    const night = { ...calmDay, night: 1 };

    it.each<[PlaceId, SoundId, SoundOfNow]>([
      ['farm', 'welding', works],
      ['hairdressers', 'salon', works],
      ['borja', 'fountain', works],
      ['cornfield', 'cows', works],
      ['harbour', 'harbour', works],
      ['workshop', 'workshop', works],
      ['furancho', 'furancho', works],
      ['antenna', 'antenna', works],
      ['mr-mars', 'antenna', works],
      ['fiesta', 'party', { ...night, band: true }],
      ['lp45', 'club', night],
    ])('%s is heard by its %s, also on a phone', (place, sound, now) => {
      expect(heardFrom(place, now)[0]).toBe(sound);
      expect(heardFrom(place, now, true)[0]).toBe(sound);
    });

    it.each<[PlaceId, SoundId]>([
      ['riazor', 'stadium'],
      ['san-anton', 'harbour'],
      ['cuvi', 'people'],
      ['rande', 'traffic'],
      ['santiago', 'bagpipe'],
      ['farm', 'welding'],
    ])('%s has its %s in front of the rest', (place, sound) => {
      expect(heardFrom(place, works)[0]).toBe(sound);
    });

    it('and both stadiums are heard by their people, louder when there is a goal (LIF-18)', () => {
      for (const { at: grass } of stadiums) {
        const over = { ...grass, y: grass.y + 9, ...facingNorth };
        const [quiet, goal] = [0.2, 1].map((cheers) => listenFrom(over, { ...works, cheers }));
        const { stadium, ...others } = quiet ?? listenFrom(over, works);
        const second = Math.max(...Object.values(others).map(({ volume }) => volume));
        expect(stadium.volume).toBeGreaterThan(second);
        expect(goal?.stadium.volume).toBeGreaterThan(stadium.volume * 1.05);
      }
    });

    // The one of Vigo is in the middle of its picture, and Riazor is next to the city
    it('and nobody hears the football from another place (SND-04)', () => {
      const heard = placeIds.flatMap((place) =>
        [false, true].flatMap((isTall) => {
          const view = placesOnMap[place][isTall ? 'tall' : 'wide'];
          const listener = { ...earOf(cameraPosition(view), view, isTall), ...facingNorth };
          const crowd = listenFrom(listener, { ...works, cheers: 1 }).stadium.volume;
          const shouts = stadiums.flatMap(({ at: grass }) =>
            (['goal', 'miss', 'whistle', 'ball'] as const).map(
              (moment) => hearOnce(listener, moment, grass).volume,
            ),
          );
          return Math.max(crowd, ...shouts) > 0.004 ? [place] : [];
        }),
      );
      expect(new Set(heard)).toEqual(new Set(['riazor', 'coruna', 'vigo']));
    });

    it('and LP45 is muffled from the street, and whole for who is at its door (SND-06)', () => {
      for (const isPhone of [false, true]) {
        const { wide, tall } = placesOnMap.lp45;
        const view = isPhone ? tall : wide;
        const atTheDoor = Object.assign(earOf(cameraPosition(view), view, isPhone), facingNorth);
        const { volume } = listenFrom(atTheDoor, night).club;
        expect(throughTheDoor(volume)).toBeGreaterThan(9000);
      }
      expect(throughTheDoor(0.1)).toBeLessThan(800);
      expect(throughTheDoor(0)).toBeGreaterThan(300);
    });

    it('and never more than two things at once, besides the air', () => {
      const crowded = placeIds.filter((place) =>
        [works, night].some((now) => heardFrom(place, now).length > 2),
      );
      expect(crowded).toEqual([]);
    });

    it('and always so loud, also where there is nobody: from every place and from the open sea', () => {
      const seen = placeIds.flatMap((place) =>
        (['wide', 'tall'] as const).map((shape) => {
          const view = placesOnMap[place][shape];
          return Object.assign(earOf(cameraPosition(view), view, shape === 'tall'), facingNorth);
        }),
      );
      const volumes = [...seen, { x: -160, y: 6, z: 40, ...facingNorth }].flatMap((listener) =>
        [works, night].flatMap((now) =>
          Object.values(listenFrom(listener, now)).map(({ volume }) => volume),
        ),
      );
      expect(volumes.every((volume) => Number.isFinite(volume))).toBe(true);
    });

    it('has the sea on the coast, and not in a village of the interior', () => {
      const inland = ['frades', 'farm', 'house', 'ordes', 'santiago', 'antenna'] as const;
      expect(Math.max(...inland.map(seaAt))).toBeLessThan(0.02);
      expect(Math.min(...(['lighthouse', 'tower', 'cies'] as const).map(seaAt))).toBeGreaterThan(
        0.18,
      );
    });

    it('and cities are heard by their people and their streets', () => {
      expect(heardFrom('santiago', calmDay)).toContain('people');
      expect(heardFrom('santiago', calmDay)).toContain('bagpipe');
      expect(heardFrom('ordes', calmDay)).toContain('people');
      expect(heardFrom('coruna', calmDay)).toContain('people');
      expect(heardFrom('vigo', { ...calmDay, festival: 'christmas' })).toContain('christmas');
    });
  });

  it('is not welded for the whole council: only for who comes near (SND-04)', () => {
    const others = ['ordes', 'alameda', 'lp45', 'borja', 'brother', 'hairdressers'] as const;
    expect(Math.max(...others.map(weldingFrom))).toBeLessThan(0.1);
    expect(weldingFrom('farm')).toBeGreaterThan(0.3);
  });

  it('is only welded while there is light in the arc', () => {
    const roof: Listener = { x: 39, y: 7, z: -10, ...facingNorth };
    expect(listenFrom(roof, calmDay).welding.volume).toBe(0);
    expect(listenFrom(roof, { ...calmDay, arc: 1 }).welding.volume).toBeGreaterThan(0.5);
  });
});

/** What comes out in a place, in LUFS, before and after it is turned. */
const outOf = (view: CameraView, now: SoundOfNow) => {
  const heard = listenFrom({ ...earFrom(view), ...facingNorth }, now);
  const power = soundIds.reduce(
    (sum, id) => sum + (heard[id].volume * 10 ** (howLoud[id] / 20)) ** 2,
    0,
  );
  const before = 10 * Math.log10(power);
  return { before, after: before + 20 * Math.log10(normalTone(heard)) };
};
const between = (all: readonly number[]) => Math.max(...all) - Math.min(...all);

describe('how loud the map is wherever one is (SND-13)', () => {
  const skies: readonly SoundOfNow[] = [
    calmDay,
    { ...calmDay, night: 1, band: true },
    { ...calmDay, rain: 1, wind: 1 },
  ];
  const everywhere = placeIds.flatMap((id) =>
    skies.flatMap((now) =>
      [placesOnMap[id].wide, placesOnMap[id].tall].map((view) => outOf(view, now)),
    ),
  );

  it('is the same tone in every place, by day, at night and in a storm', () => {
    expect(between(everywhere.map(({ before }) => before))).toBeGreaterThan(14);
    expect(between(everywhere.map(({ after }) => after))).toBeLessThan(6);
    for (const { after } of everywhere) {
      expect(after).toBeGreaterThan(-33);
      expect(after).toBeLessThan(-25);
    }
  });

  it('leaves a street louder than a hill: an ear does not get used all the way', () => {
    const [street, hill] = [placesOnMap.murals.wide, placesOnMap.terraces.wide].map((view) =>
      outOf(view, calmDay),
    );
    expect(street?.after).toBeGreaterThan(hill?.after ?? 0);
  });

  it('does not look for something to be heard where there is nothing', () => {
    const nothing = Object.fromEntries(soundIds.map((id) => [id, { volume: 0, side: 0 }]));
    expect(normalTone({ ...listenFrom(square, calmDay), ...nothing })).toBe(1);
  });
});
