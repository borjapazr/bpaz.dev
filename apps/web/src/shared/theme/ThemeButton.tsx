import { useSyncExternalStore } from 'react';

import { useSiteText } from '../i18n/use-locale.ts';
import { currentTheme, setTheme, type Theme } from './theme.ts';

import styles from './ThemeButton.module.css';

function subscribe(listener: () => void) {
  const observer = new MutationObserver(listener);
  observer.observe(document.documentElement, { attributeFilter: ['data-theme'] });
  return () => {
    observer.disconnect();
  };
}

const themeOnServer = (): Theme => 'light';

export function ThemeButton() {
  const { theme: text } = useSiteText();
  const theme = useSyncExternalStore(subscribe, currentTheme, themeOnServer);
  const next: Theme = theme === 'dark' ? 'light' : 'dark';
  const label = next === 'dark' ? text.toDark : text.toLight;
  return (
    <button
      type="button"
      className={styles['button']}
      aria-label={label}
      title={label}
      onClick={() => {
        setTheme(next);
      }}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        {next === 'dark' ? (
          <path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5Z" />
        ) : (
          <path d="M12 7.5a4.5 4.5 0 1 0 0 9a4.5 4.5 0 1 0 0-9M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6 19 19M19 5l-1.4 1.4M6.4 17.6 5 19" />
        )}
      </svg>
    </button>
  );
}
