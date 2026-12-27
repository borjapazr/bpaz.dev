import { repository } from '@bpaz/content';
import { Link } from '@tanstack/react-router';

import { useLocale, useSiteText } from '../../shared/i18n/use-locale.ts';
import { ExternalLink } from '../../shared/ui/ExternalLink.tsx';
import { MapCredits } from '../../shared/ui/MapCredits.tsx';

import styles from './SiteFooter.module.css';

/** The foot of the sheet: whose it is, where to find him, how it is made, and who the map is owed to. */
export function SiteFooter() {
  const locale = useLocale();
  const { footer, making, privacy } = useSiteText();
  return (
    <footer className={styles['footer']}>
      <div className={styles['border']} aria-hidden="true" />
      <div className={styles['columns']}>
        <div className={styles['who']}>
          <strong>Borja Paz</strong>
          <p>{footer.who}</p>
        </div>
        <nav aria-labelledby="footer-find">
          <h2 id="footer-find">{footer.find}</h2>
          <ul>
            <li>
              <ExternalLink href="https://github.com/borjapazr">GitHub</ExternalLink>
            </li>
            <li>
              <ExternalLink href="https://linkedin.com/in/borjapazr">LinkedIn</ExternalLink>
            </li>
            <li>
              <ExternalLink href="https://x.com/borjapazr">X</ExternalLink>
            </li>
            <li>
              <a href={`/${locale}/feed.xml`}>{footer.feed}</a>
            </li>
          </ul>
        </nav>
        <nav aria-labelledby="footer-inside">
          <h2 id="footer-inside">{footer.inside}</h2>
          <ul>
            <li>
              <Link to="/$locale/making" params={{ locale }}>
                {making}
              </Link>
            </li>
            <li>
              <ExternalLink href={repository}>{footer.code}</ExternalLink>
            </li>
            <li>
              <Link to="/$locale/privacy" params={{ locale }}>
                {privacy}
              </Link>
            </li>
          </ul>
        </nav>
      </div>
      <div className={styles['small']}>
        <MapCredits />
        <p>{footer.noCookies}</p>
      </div>
    </footer>
  );
}
