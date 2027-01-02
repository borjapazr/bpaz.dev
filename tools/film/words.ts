/**
 * The big words of the trailer. In the picture they are in Spanish, and who reads another language has them in the
 * captions. They are the ones of the site: `description` and `lead` of the map.
 */
export const languages = ['es', 'gl', 'en'] as const;
export type Language = (typeof languages)[number];
export type InEachLanguage = Readonly<Record<Language, string>>;

export interface Said {
  /** In two lines, as they are seen. */
  readonly lines: readonly [first: string, second: string];
  readonly gl: string;
  readonly en: string;
}

/** By the shot where they are. */
export const said = {
  skim: {
    lines: ['Galicia', 'en miniatura.'],
    gl: 'Galicia en miniatura.',
    en: 'Galicia in miniature.',
  },
  speedboat: {
    lines: ['El mar,', 'lo que escribo.'],
    gl: 'O mar, o que escribo.',
    en: 'The sea, what I write.',
  },
  village: {
    lines: ['La tierra', 'cuenta quién soy.'],
    gl: 'A terra conta quen son.',
    en: 'The land tells who I am.',
  },
  nightfall: {
    lines: ['Y lo que', 'se me ocurre.'],
    gl: 'E o que se me ocorre.',
    en: 'And whatever crosses my mind.',
  },
} as const satisfies Readonly<Record<string, Said>>;

/** The last ones come when the camera has got far enough for the whole country to be under them. */
export const goodbye = {
  shot: 'farewell',
  /** Seconds after the shot begins: the shade, the address and what is under it. */
  shade: 5.8,
  address: 6.4,
  invitation: 7.15,
  says: {
    es: 'Entra en mi mundo',
    gl: 'Entra no meu mundo',
    en: 'Enter my world',
  } satisfies InEachLanguage,
} as const;
