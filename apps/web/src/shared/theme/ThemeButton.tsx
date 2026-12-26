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
  return (
    <button
      type="button"
      className={styles['button']}
      onClick={() => {
        setTheme(next);
      }}
    >
      {next === 'dark' ? text.toDark : text.toLight}
    </button>
  );
}
