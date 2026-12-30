import { Link, useMatch } from '@tanstack/react-router';
import { useRef } from 'react';

import { LanguageMenu } from '../i18n/LanguageMenu.tsx';
import { useLocale } from '../i18n/use-locale.ts';
import { sectionFrom } from '../stage/two-sides.ts';
import { useHere, wayTo } from '../stage/use-here.ts';
import { ThemeButton } from '../theme/ThemeButton.tsx';
import { SoundButton } from './SoundButton.tsx';
import { useGlide } from './use-glide.ts';

import styles from './TopBar.module.css';

/** What belongs to the whole site and not to a page: whose it is, its language and its light. */
export function TopBar() {
  const locale = useLocale();
  const here = useHere();
  const isHome = useMatch({ from: '/$locale/', shouldThrow: false }) !== undefined;
  const isWorld = useMatch({ from: '/$locale/world/{-$place}', shouldThrow: false }) !== undefined;
  const [bar, tools] = [useRef<HTMLElement>(null), useRef<HTMLDivElement>(null)];
  useGlide({ bar, tools }, isWorld);
  return (
    <header ref={bar} className={styles['bar']} data-over={isWorld ? 'world' : 'paper'}>
      {/* The front page already says it, and very big */}
      {isHome ? null : (
        <Link
          {...wayTo(sectionFrom(here, 'home'), locale)}
          className={styles['name']}
          translate="no"
          data-brand
          data-comes-out
        >
          Borja Paz
        </Link>
      )}
      <div ref={tools} className={styles['tools']} data-settings>
        <LanguageMenu />
        <ThemeButton />
        {isWorld ? <SoundButton /> : null}
      </div>
    </header>
  );
}
