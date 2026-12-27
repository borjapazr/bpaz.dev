export interface Mood {
  readonly sun: readonly [number, number, number];
  readonly sunColour: string;
  readonly sunPower: number;
  readonly skyLight: string;
  readonly groundLight: string;
  readonly ambientPower: number;
  readonly skyHigh: string;
  readonly skyLow: string;
  readonly sea: string;
  readonly seaShine: string;
  /** Foam, and what is left of it in shallow water. */
  readonly seaFoam: string;
  readonly nightLights: number;
}

/** The light of the world goes with the theme of the site. The hours of the day come later. */
export const moods = {
  light: {
    sun: [70, 96, 74],
    sunColour: '#fff1d6',
    sunPower: 3.3,
    skyLight: '#cfe2ff',
    groundLight: '#7d7a5c',
    ambientPower: 1.85,
    skyHigh: '#5b9bd8',
    skyLow: '#dce8f2',
    sea: '#0b5674',
    seaShine: '#b9d6e4',
    seaFoam: '#e9f6f4',
    nightLights: 0,
  },
  dark: {
    sun: [-60, 90, 50],
    sunColour: '#9fb7ff',
    sunPower: 0.95,
    skyLight: '#5a72c4',
    groundLight: '#1c2547',
    ambientPower: 1.05,
    skyHigh: '#060d2b',
    skyLow: '#1b2f74',
    sea: '#061a3c',
    seaShine: '#31508f',
    seaFoam: '#7f9fd6',
    nightLights: 1.6,
  },
} as const satisfies Record<'light' | 'dark', Mood>;
