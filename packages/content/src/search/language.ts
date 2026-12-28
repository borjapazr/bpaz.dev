import type { Locale } from '@bpaz/contracts';

import { plain } from './plain.ts';

/**
 * Small words of each language, and the ones with which somebody asks about a family. The ones that two of them share say nothing: "o" is "the" in Galician and
 * "or" in Spanish, and "no" is "in the" and "not".
 */
const marks: Readonly<Record<Locale, ReadonlySet<string>>> = {
  es: new Set(
    `el los las del al y con una lo le les donde hace hizo quien quienes cual cuando cuantos hay es
    ha muy pero tu su sus mi este esta eso esto aqui dime dame hazme ensename llevame por me puedo puedes quiero sin
    o no os das e llama llaman madre padre padres hermano hermana`.split(/\s+/),
  ),
  gl: new Set(
    `o os as do dos da das ao aos no na nos nas unha unhas e cunha onde fai fixo quen quens cal cando
    cantos hai moi pero ti seu sua seus suas meu este esta iso isto aqui dime dame faime ensiname
    levame polo pola non teno e me con podo podes quero sen chama chaman nai pai irman irma`.split(
      /\s+/,
    ),
  ),
  en: new Set(
    `the of and to in is are was were what where who whom which when how many does did do his her he
    she it this that here tell show take me about with from has have can could would should name mother father brother`.split(
      /\s+/,
    ),
  ),
};

/**
 * In which language somebody writes. Spanish and Galician share most of their words, so what is
 * counted is what only one of them says. When it is not clear, it is the language of the site.
 */
export function languageOf(text: string, fallback: Locale): Locale {
  const words = plain(text).split(' ');
  const count = (locale: Locale) => {
    const others = Object.entries(marks).filter(([other]) => other !== locale);
    return words.filter(
      (word) => marks[locale].has(word) && others.every(([, their]) => !their.has(word)),
    ).length;
  };
  const [first, second] = (['es', 'gl', 'en'] as const)
    .map((locale) => ({ locale, score: count(locale) }))
    .toSorted((a, b) => b.score - a.score);
  return first && first.score > (second?.score ?? 0) ? first.locale : fallback;
}
