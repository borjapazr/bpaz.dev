import type { MomentOfDay, WeatherId } from '@bpaz/contracts';
import {
  Color,
  type DirectionalLight,
  Fog,
  type HemisphereLight,
  type Scene,
  Vector3,
} from 'three';

import { foretold, type Forecast, noForecast } from '../../domain/forecast.ts';
import {
  type Daylight,
  dayInMs,
  daylightOf,
  type GalicianTime,
  galicianTime,
  lightAt,
  momentOf,
  moonPhase,
} from '../../domain/hours.ts';
import { weatherOf, weathers } from '../../domain/weather.ts';
import { nightMaterials } from '../materials/night-lights.ts';
import { createMood, type Moment, type Mood, paintMood } from './moods.ts';

/** What somebody has chosen. Without a choice, it is the hour and the weather of Galicia. */
interface Chosen {
  readonly hour: number | null;
  readonly weather: WeatherId | null;
  /** Days since 1970: the sun of August goes down much later than the one of Christmas. */
  readonly day: number | null;
  /** From one new moon, 0, to the next, 1. Only for who needs it full. */
  readonly moon: number | null;
}

/** An hour can also be asked for by its name, which depends on when the sun comes up today. */
export interface SkyChoice extends Chosen {
  readonly moment: MomentOfDay;
}

function hourOf(moment: MomentOfDay, { rises, sets }: Daylight): number {
  return { sunrise: rises + 0.35, midday: 13, sunset: sets - 0.4, night: 23 }[moment];
}

export interface SkyNow {
  readonly hour: number;
  readonly weather: WeatherId;
  readonly isReal: boolean;
  /** The weather is the one that it is there, and not the one that the map makes up when nobody tells it. */
  readonly isForetold: boolean;
  readonly daylight: Daylight;
  /** What somebody has chosen of it. Null for what comes from Galicia. */
  readonly chosen: Pick<Chosen, 'hour' | 'weather'>;
}

interface Options {
  readonly scene: Scene;
  readonly sun: DirectionalLight;
  readonly ambient: HemisphereLight;
  readonly painted: readonly { paint(mood: Mood): void }[];
  readonly calm: boolean;
  readonly onSky: (now: SkyNow) => void;
}

export interface Hours {
  readonly mood: Mood;
  /** As it is going to be, though its colours are still on their way. */
  readonly sky: SkyNow | null;
  /** What somebody has asked for, to be able to leave it as it was. */
  readonly choice: Chosen;
  /** The one of the map: the real one, or the one that somebody has asked for. */
  readonly hour: number;
  /** Days since 1970, of the map too. */
  readonly day: number;
  /** When the sun comes up and goes down on that day. */
  readonly daylight: Daylight;
  /** Changes on their own, such as the first light, take some seconds. */
  choose(choice: Partial<SkyChoice>): void;
  /** Somebody knows what the weather is like there. The sky changes little by little, as when it is chosen. */
  learn(forecast: Forecast): void;
  /** As it is going to be, at once: nobody is looking yet. */
  arrive(): void;
  /** Moves the light on. Says if something has to be drawn, and if the shadows are old. */
  update(elapsed: number): { readonly changed: boolean; readonly shadows: boolean };
  /** Lightning, from 0 to 1: more light on everything for an instant, and nothing painted again. */
  flare(amount: number): void;
  /** Everything at its place now, such as when a piece arrives. */
  repaint(): void;
}

const names = [
  'day',
  'gold',
  'pink',
  'course',
  'nightCourse',
  'cloud',
  'rain',
  'mist',
  'wind',
  'storm',
] as const;
type Changing = Record<(typeof names)[number], number>;

const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;

/** The light of the map: what hour it is, what the sky is like, and how both change. */
export function createHours({ scene, sun, ambient, painted, calm, onSky }: Options): Hours {
  const mood = createMood();
  const fog = new Fog(0, 320, 1150);
  scene.fog = fog;
  let choice: Chosen = { hour: null, weather: null, day: null, moon: null };
  let forecast = noForecast;
  let now: (Changing & { moon: number }) | null = null;
  let told = '';
  let sky: SkyNow | null = null;
  let hourNow = 12;
  let dayNow = 0;
  let daylightNow: Daylight = { rises: 8, sets: 20 };
  let sinceAsked = Number.POSITIVE_INFINITY;
  let goal = read();
  const shadowsFrom = new Vector3();
  const flash = new Color('#c9d6ff');

  /** The day that it is on the map, with the hour of its clocks. */
  function readTime(): GalicianTime {
    const time = galicianTime(new Date());
    if (choice.day === null) return time;
    const { offset } = galicianTime(new Date((choice.day + 0.5) * dayInMs));
    return { ...time, day: choice.day, offset };
  }

  function read(): Moment {
    const time = readTime();
    const hour = choice.hour ?? time.hour;
    hourNow = hour;
    dayNow = time.day;
    // Another day has the weather of a day like that one: nobody knows the real one
    const real =
      choice.weather === null && choice.day === null
        ? foretold(forecast, momentOf({ ...time, hour }))
        : undefined;
    const weather = choice.weather ?? real ?? weatherOf(time.day, hour);
    const daylight = daylightOf(time.day, time.offset);
    daylightNow = daylight;
    const isReal = choice.hour === null && choice.weather === null;
    sky = {
      hour,
      weather,
      isReal,
      isForetold: real !== undefined,
      daylight,
      chosen: { hour: choice.hour, weather: choice.weather },
    };
    const said = `${hour.toFixed(2)} ${weather} ${choice.hour === null} ${choice.weather === null} ${sky.isForetold}`;
    if (said !== told) {
      told = said;
      onSky(sky);
    }
    return {
      ...lightAt(hour, daylight),
      ...weathers[weather],
      moon: choice.moon ?? moonPhase(time.day, hour),
    };
  }

  function apply(): void {
    if (!now) return;
    paintMood(mood, now);
    sun.color.copy(mood.sunColour);
    sun.intensity = mood.sunPower;
    sun.position.copy(mood.sun).add(sun.target.position);
    ambient.color.copy(mood.skyLight);
    ambient.groundColor.copy(mood.groundLight);
    ambient.intensity = mood.ambientPower;
    fog.color.copy(mood.haze);
    fog.near = mood.fogNear;
    fog.far = mood.fogFar;
    for (const one of painted) one.paint(mood);
    for (const [material, { glow }] of nightMaterials) {
      material.emissiveIntensity = mood.nightLights * glow;
    }
  }

  return {
    mood,
    get choice() {
      return choice;
    },
    get sky() {
      return sky;
    },
    get hour() {
      return hourNow;
    },
    get day() {
      return dayNow;
    },
    get daylight() {
      return daylightNow;
    },
    choose({ moment, ...next }) {
      choice = { ...choice, ...next };
      if (moment) {
        const { day, offset } = readTime();
        choice = { ...choice, hour: hourOf(moment, daylightOf(day, offset)) };
      }
      goal = read();
    },
    learn(news) {
      forecast = news;
      goal = read();
    },
    arrive() {
      now = { ...goal };
      apply();
    },
    update(elapsed) {
      sinceAsked += elapsed;
      // The real hour goes on alone, and nobody can see it move
      if (sinceAsked > 20) {
        sinceAsked = 0;
        goal = read();
      }
      if (now === null || calm) {
        const isNew = now === null || names.some((name) => now?.[name] !== goal[name]);
        now = { ...goal };
        if (isNew) apply();
        return { changed: isNew, shadows: isNew };
      }
      const amount = 1 - Math.exp(-elapsed * 2.4);
      let difference = 0;
      for (const name of names) {
        const step = (goal[name] - now[name]) * amount;
        difference = Math.max(difference, Math.abs(goal[name] - now[name]));
        now[name] += step;
      }
      if (difference < 0.0008) return { changed: false, shadows: false };
      now.moon = goal.moon;
      apply();
      // Shadows draw the whole map again: only when the sun has really moved
      const shadows = shadowsFrom.angleTo(mood.sun) > 0.012;
      if (shadows) shadowsFrom.copy(mood.sun);
      return { changed: true, shadows };
    },
    flare(amount) {
      ambient.intensity = mood.ambientPower * (1 + amount * mix(1.9, 1.1, now?.day ?? 1));
      fog.color.copy(mood.haze).lerp(flash, amount * mix(0.26, 0.4, now?.day ?? 1));
    },
    repaint: apply,
  };
}
