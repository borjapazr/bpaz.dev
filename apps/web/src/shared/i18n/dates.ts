import type { Locale, Localised } from '@bpaz/contracts';

/**
 * The months are ours because Chrome does not know Galician: it wrote its dates in English, in the
 * middle of a page that says everything else in its own language.
 */
const months: Localised<readonly string[]> = {
  es: 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split(
    ' ',
  ),
  gl: 'xaneiro febreiro marzo abril maio xuño xullo agosto setembro outubro novembro decembro'.split(
    ' ',
  ),
  en: 'January February March April May June July August September October November December'.split(
    ' ',
  ),
};

function partsOf(date: string, locale: Locale) {
  const [year = '', month = '1', day = '1'] = date.split('-');
  return { year, month: months[locale][Number(month) - 1] ?? '', day: Number(day) };
}

/** As people say it: "27 de decembro de 2026", "27 December 2026". */
export function longDate(date: string, locale: Locale): string {
  const { year, month, day } = partsOf(date, locale);
  return locale === 'en' ? `${day} ${month} ${year}` : `${day} de ${month} de ${year}`;
}

/** For a list: "dec 2026". */
export function monthAndYear(date: string, locale: Locale): string {
  const { year, month } = partsOf(date, locale);
  return `${month.slice(0, 3)} ${year}`;
}
