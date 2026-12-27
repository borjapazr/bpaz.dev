import { defaultLocale, isLocale, type Locale } from '@bpaz/contracts';

/** First language of an `Accept-Language` header that the site speaks. */
export function preferredLocale(header: string | null | undefined): Locale {
  const wanted = (header ?? '')
    .split(',')
    .map((entry) => {
      const [tag = '', quality] = entry.trim().split(';q=');
      return { language: tag.toLowerCase().split('-')[0], quality: Number(quality ?? 1) };
    })
    .toSorted((a, b) => b.quality - a.quality);
  return (
    wanted.map((entry) => entry.language).find((language) => isLocale(language)) ?? defaultLocale
  );
}
