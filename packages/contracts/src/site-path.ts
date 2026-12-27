import type { Page } from './action.ts';
import { isLocale, type Localised } from './locale.ts';

/**
 * Inside the code every page has one address, in English: `/gl/writing/x`.
 * Outside, each language has its own: `/gl/escritos/x`. These two functions are the only bridge.
 */
type Section = Exclude<Page, 'home'>;

function isSection(value: string): value is Section {
  return value in sections;
}

const sections: Record<Section, Localised<string>> = {
  writing: { es: 'escritos', gl: 'escritos', en: 'writing' },
  about: { es: 'quien-soy', gl: 'quen-son', en: 'about' },
  world: { es: 'mundo', gl: 'mundo', en: 'world' },
  making: { es: 'como-esta-hecha', gl: 'como-esta-feita', en: 'how-it-is-made' },
  privacy: { es: 'privacidad', gl: 'privacidade', en: 'privacy' },
};

function translate(
  pathname: string,
  find: (segment: string, locale: keyof Localised<string>) => string | undefined,
): string {
  const [empty, locale, section, ...rest] = pathname.split('/');
  if (!isLocale(locale) || section === undefined) return pathname;
  const translated = find(section, locale);
  return translated === undefined ? pathname : [empty, locale, translated, ...rest].join('/');
}

export function toPublicPath(pathname: string): string {
  return translate(pathname, (section, locale) =>
    isSection(section) ? sections[section][locale] : undefined,
  );
}

export function toInternalPath(pathname: string): string {
  return translate(
    pathname,
    (section, locale) =>
      Object.entries(sections).find(([, names]) => names[locale] === section)?.[0],
  );
}
