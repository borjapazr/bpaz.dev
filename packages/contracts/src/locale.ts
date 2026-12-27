import { z } from 'zod';

export const locales = ['es', 'gl', 'en'] as const;
export const localeSchema = z.enum(locales);
export type Locale = z.infer<typeof localeSchema>;

/** The same text in every language. A missing language does not compile. */
export type Localised<Text> = Readonly<Record<Locale, Text>>;

export const defaultLocale: Locale = 'es';

export function isLocale(value: unknown): value is Locale {
  return localeSchema.safeParse(value).success;
}
