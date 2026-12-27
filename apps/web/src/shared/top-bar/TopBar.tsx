import { Link, useMatch } from '@tanstack/react-router';

import { LanguageMenu } from '../i18n/LanguageMenu.tsx';
import { useLocale } from '../i18n/use-locale.ts';
import { ThemeButton } from '../theme/ThemeButton.tsx';
import { SoundButton } from './SoundButton.tsx';

import styles from './TopBar.module.css';

/** What belongs to the whole site and not to a page: whose it is, its language and its light. */
export function TopBar() {
  const locale = useLocale();
  const isHome = useMatch({ from: '/$locale/', shouldThrow: false }) !== undefined;
  const isWorld = useMatch({ from: '/$locale/world/{-$place}', shouldThrow: false }) !== undefined;
  return (
    <header className={styles['bar']} data-over={isWorld ? 'world' : 'paper'}>
      {/* The front page already says it, and very big */}
      {isHome ? null : (
        <Link to="/$locale" params={{ locale }} className={styles['name']}>
          Borja Paz
        </Link>
      )}
      <LanguageMenu />
      <ThemeButton />
      {isWorld ? <SoundButton /> : null}
    </header>
  );
}
