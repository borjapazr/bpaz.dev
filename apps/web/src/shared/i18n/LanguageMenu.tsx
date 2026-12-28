import { type Locale, locales } from '@bpaz/contracts';
import { Link } from '@tanstack/react-router';

import { useLocale, useSiteText } from './use-locale.ts';

import styles from './LanguageMenu.module.css';

const names: Record<Locale, string> = { es: 'Español', gl: 'Galego', en: 'English' };

/** Each link leads to the same page in another language. */
export function LanguageMenu() {
  const current = useLocale();
  const { navigation } = useSiteText();
  return (
    <nav className={styles['menu']} aria-label={navigation.language}>
      {locales.map((locale) => (
        <Link
          key={locale}
          to="."
          params={(previous) => ({ ...previous, locale })}
          hrefLang={locale}
          lang={locale}
          aria-current={locale === current}
          // What is seen goes first: whoever talks to their computer says what they see
          aria-label={`${locale.toUpperCase()}, ${names[locale]}`}
          title={names[locale]}
        >
          {locale.toUpperCase()}
        </Link>
      ))}
    </nav>
  );
}
