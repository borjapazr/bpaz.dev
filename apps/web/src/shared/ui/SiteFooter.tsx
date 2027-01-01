import { repository } from '@bpaz/content';
import { Link } from '@tanstack/react-router';

import { useLocale, useSiteText } from '../i18n/use-locale.ts';
import { ExternalLink } from './ExternalLink.tsx';
import { MapCredits } from './MapCredits.tsx';
import { NetworkSign } from './NetworkSign.tsx';
import { SiteVersion } from './SiteVersion.tsx';

import styles from './SiteFooter.module.css';

/** Where everything ends: whose it is, where to find him, how it is made, and who the map is owed to. */
export function SiteFooter() {
  const locale = useLocale();
  const { footer, home, making, connect, privacy } = useSiteText();
  return (
    <footer className={styles['footer']}>
      <div className={styles['who']}>
        <div>
          <strong translate="no">Borja Paz</strong>
          <p>
            <b>{home.trade.role}</b> {home.trade.at}&nbsp;
            <Link to="/$locale/world/{-$place}" params={{ locale, place: 'inditex' }}>
              Inditex
            </Link>
          </p>
          <p>{home.trade.about}</p>
        </div>
        <nav aria-label={footer.find} className={styles['networks']}>
          <ExternalLink href="https://github.com/borjapazr">
            <NetworkSign of="github" name="GitHub" />
          </ExternalLink>
          <ExternalLink href="https://linkedin.com/in/borjapazr">
            <NetworkSign of="linkedin" name="LinkedIn" />
          </ExternalLink>
          <ExternalLink href="https://x.com/borjapazr">
            <NetworkSign of="x" name="X" />
          </ExternalLink>
          <a href={`/${locale}/feed.xml`}>
            <NetworkSign of="feed" name={footer.feed} />
          </a>
        </nav>
      </div>
      <div className={styles['row']}>
        <nav aria-label={footer.inside}>
          <Link to="/$locale/making" params={{ locale }}>
            {making}
          </Link>
          <Link to="/$locale/connect" params={{ locale }}>
            {connect}
          </Link>
          <Link to="/$locale/privacy" params={{ locale }}>
            {privacy}
          </Link>
          <ExternalLink href={repository}>{footer.code}</ExternalLink>
        </nav>
      </div>
      <div className={styles['small']}>
        <MapCredits />
        <p>
          {footer.noCookies} <SiteVersion />
        </p>
      </div>
    </footer>
  );
}
