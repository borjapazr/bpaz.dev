import { Color, Vector3 } from 'three';

import { type Light, moonAt, sunAt } from '../../domain/hours.ts';
import type { Weather } from '../../domain/weather.ts';

/** Everything that the light of a moment changes. One object, always the same, that is repainted. */
export interface Mood {
  readonly sun: Vector3;
  /** Where it is seen: low over the sea, whatever the shadows say. */
  readonly sunInSky: Vector3;
  /** From 0, behind the clouds or under the sea, to 1. */
  sunShown: number;
  /** How much of a sunset or a sunrise there is, from 0 to 1. */
  evening: number;
  readonly moon: Vector3;
  readonly moonLight: Vector3;
  readonly sunColour: Color;
  sunPower: number;
  readonly skyLight: Color;
  readonly groundLight: Color;
  ambientPower: number;
  readonly skyHigh: Color;
  readonly skyLow: Color;
  readonly cloudLight: Color;
  readonly cloudShade: Color;
  readonly glow: Color;
  /** What is far away: a bit bluer than the horizon, or a sunset would paint the whole map. */
  readonly haze: Color;
  readonly sea: Color;
  readonly seaShine: Color;
  /** Foam, and what is left of it in shallow water. */
  readonly seaFoam: Color;
  nightLights: number;
  /** From 0 to 1. */
  night: number;
  cloud: number;
  rain: number;
  mist: number;
  wind: number;
  storm: number;
  /** Where the fog begins and where nothing else is seen, in metres. */
  fogNear: number;
  fogFar: number;
}

const colourNames = [
  'sunColour',
  'skyLight',
  'groundLight',
  'skyHigh',
  'skyLow',
  'cloudLight',
  'cloudShade',
  'glow',
  'haze',
  'sea',
  'seaShine',
  'seaFoam',
] as const;
type Palette = Readonly<Record<(typeof colourNames)[number], string>>;

const palettes = {
  day: {
    sunColour: '#fff1d6',
    skyLight: '#cfe2ff',
    groundLight: '#7d7a5c',
    skyHigh: '#4a90d6',
    skyLow: '#cfe2f0',
    cloudLight: '#ffffff',
    cloudShade: '#a9bfd3',
    glow: '#fff0c8',
    haze: '#cfe2f0',
    sea: '#0b5674',
    seaShine: '#b9d6e4',
    seaFoam: '#e9f6f4',
  },
  night: {
    sunColour: '#9fb7ff',
    skyLight: '#5a72c4',
    groundLight: '#1c2547',
    skyHigh: '#050b26',
    skyLow: '#1b2f74',
    cloudLight: '#33468c',
    cloudShade: '#141f4c',
    glow: '#000000',
    haze: '#1b2f74',
    sea: '#061a3c',
    seaShine: '#31508f',
    seaFoam: '#7f9fd6',
  },
  gold: {
    sunColour: '#ffb35e',
    skyLight: '#b9bfe2',
    groundLight: '#75685c',
    skyHigh: '#4a78b8',
    skyLow: '#ffcf9a',
    cloudLight: '#ffdcae',
    cloudShade: '#9a8aa6',
    glow: '#ff9a4d',
    haze: '#f3cfb6',
    sea: '#27538c',
    seaShine: '#ffc9a2',
    seaFoam: '#ffe6cd',
  },
  pink: {
    sunColour: '#ffae90',
    skyLight: '#8e9ad8',
    groundLight: '#3f4669',
    skyHigh: '#3f5fae',
    skyLow: '#f6bfae',
    cloudLight: '#ffc4b2',
    cloudShade: '#6f6fa6',
    glow: '#ff8f7a',
    haze: '#c3aecb',
    sea: '#1c3f72',
    seaShine: '#b7a9cc',
    seaFoam: '#d9d3e6',
  },
  grey: {
    sunColour: '#e9eef2',
    skyLight: '#c3cdd6',
    groundLight: '#6d6f66',
    skyHigh: '#8b9dae',
    skyLow: '#c6d0d7',
    cloudLight: '#d9dfe4',
    cloudShade: '#8f9ba6',
    glow: '#000000',
    haze: '#c6d0d7',
    sea: '#2a5266',
    seaShine: '#a9bcc6',
    seaFoam: '#dfe8ea',
  },
  storm: {
    sunColour: '#b9c6d2',
    skyLight: '#8d9dad',
    groundLight: '#4c4f4b',
    skyHigh: '#28323d',
    skyLow: '#67767f',
    cloudLight: '#83909b',
    cloudShade: '#2b353f',
    glow: '#000000',
    haze: '#67767f',
    sea: '#123240',
    seaShine: '#64798a',
    seaFoam: '#e8f0f1',
  },
} as const satisfies Record<string, Palette>;

type Inks = Record<keyof Palette, Color>;

const readPalette = (palette: Palette): Inks => ({
  sunColour: new Color(palette.sunColour),
  skyLight: new Color(palette.skyLight),
  groundLight: new Color(palette.groundLight),
  skyHigh: new Color(palette.skyHigh),
  skyLow: new Color(palette.skyLow),
  cloudLight: new Color(palette.cloudLight),
  cloudShade: new Color(palette.cloudShade),
  glow: new Color(palette.glow),
  haze: new Color(palette.haze),
  sea: new Color(palette.sea),
  seaShine: new Color(palette.seaShine),
  seaFoam: new Color(palette.seaFoam),
});
const inks = {
  day: readPalette(palettes.day),
  night: readPalette(palettes.night),
  gold: readPalette(palettes.gold),
  pink: readPalette(palettes.pink),
  grey: readPalette(palettes.grey),
  storm: readPalette(palettes.storm),
};

export function createMood(): Mood {
  const colours = readPalette(palettes.day);
  return {
    ...colours,
    sun: new Vector3(0, 1, 0),
    sunInSky: new Vector3(0, 1, 0),
    sunShown: 0,
    evening: 0,
    moon: new Vector3(-0.2, 0.06, -1).normalize(),
    moonLight: new Vector3(0, 0.1, 1),
    sunPower: 1,
    ambientPower: 1,
    nightLights: 0,
    night: 0,
    cloud: 0,
    rain: 0,
    mist: 0,
    wind: 0.2,
    storm: 0,
    fogNear: 320,
    fogFar: 1150,
  };
}

const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;
const smoothstep = (from: number, to: number, value: number) => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

export interface Moment extends Light, Weather {
  /** From one new moon, 0, to the next, 1. */
  readonly moon: number;
}

/** Repaints a mood for a moment. Noon with no clouds and midnight are what the site had before. */
export function paintMood(mood: Mood, moment: Moment): void {
  const { day, gold, pink, course, nightCourse, cloud, rain, mist, wind, storm, moon } = moment;
  const dull = Math.max(smoothstep(0.55, 1, cloud) * 0.75, rain * 0.9, mist * 0.8) * day;
  for (const name of colourNames) {
    mood[name]
      .copy(inks.night[name])
      .lerp(inks.day[name], day)
      .lerp(inks.gold[name], gold * (1 - pink) * 0.85)
      .lerp(inks.pink[name], pink * 0.72 * Math.max(gold, smoothstep(0, 0.4, day)))
      .lerp(inks.grey[name], dull * (1 - gold * 0.5))
      .lerp(inks.storm[name], storm * day * 0.92);
  }
  // By night it can only be blacker. Not as much as it would be: what nobody can see is not a storm, it is a black screen
  for (const name of ['skyHigh', 'skyLow', 'cloudLight', 'cloudShade', 'haze'] as const)
    mood[name].multiplyScalar(1 - storm * (1 - day) * 0.3);
  // It comes up in the east and goes down in the west, always from the south: the side we look from
  const angle = course * Math.PI;
  if (day < 0.12) mood.sun.set(-60, 90, 50);
  else mood.sun.set(Math.cos(angle) * 88, 26 + Math.sin(angle) * 74, 66 - gold * 26);
  mood.sun.setLength(140);
  const seen = sunAt(course);
  mood.sunInSky.set(seen.x, seen.y, seen.z);
  mood.evening = Math.max(gold, pink * 0.8);
  // Behind a cloud it is a stain of light, and in the fog or with rain there is none
  mood.sunShown =
    smoothstep(0.02, 0.2, day + gold) *
    (1 - 0.94 * smoothstep(0.28, 0.72, cloud)) *
    (1 - smoothstep(0.1, 0.5, mist)) *
    (1 - smoothstep(0, 0.3, rain));
  // The sun and the moon change places when both are at their weakest, so nobody sees the change
  const handover = 1 - 0.75 * Math.exp(-(((day - 0.12) / 0.09) ** 2));
  // The light of a clear night is already little, and the weather can only take a part of it
  const takes = mix(0.4, 1, day);
  mood.sunPower =
    (mix(0.95, 3.3, day) + gold * 2.1) *
    (1 - cloud * 0.3 * takes) *
    (1 - rain * 0.35 * takes) *
    (1 - mist * 0.45 * takes) *
    (1 - storm * 0.5 * takes) *
    handover;
  mood.ambientPower =
    (mix(1.05, 1.85, day) + gold * 0.3) *
    (1 + cloud * mix(0.3, 0.12, day)) *
    (1 - storm * 0.24 * day);
  mood.nightLights = 1.6 * (1 - smoothstep(0.3, 0.95, day));
  mood.night = smoothstep(0.42, 0.05, day);
  mood.cloud = cloud;
  mood.rain = rain;
  mood.mist = mist;
  mood.wind = wind;
  mood.storm = storm;
  mood.fogNear = mix(320, 60, mist);
  mood.fogFar = mix(1150, 420, mist) * (1 - rain * 0.25);
  // Low over the sea, where the general view can see it, from the left to the right of the night
  const { x, y, z } = moonAt(nightCourse);
  mood.moon.set(x, y, z);
  const turn = moon * Math.PI * 2;
  mood.moonLight.set(Math.sin(turn), 0.1, -Math.cos(turn) + 0.0001).normalize();
}
