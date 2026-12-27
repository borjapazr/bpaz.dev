import { type SiteText, siteTexts } from '@bpaz/content';
import { defaultLocale, isLocale, type Locale } from '@bpaz/contracts';
import { useParams } from '@tanstack/react-router';

export function useLocale(): Locale {
  const { locale } = useParams({ strict: false });
  return isLocale(locale) ? locale : defaultLocale;
}

export function useSiteText(): SiteText {
  return siteTexts[useLocale()];
}
