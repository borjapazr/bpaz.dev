import { Link } from '@tanstack/react-router';

import { useLocale, useSiteText } from '../../shared/i18n/use-locale.ts';
import { ExternalLink } from '../../shared/ui/ExternalLink.tsx';

import styles from './SiteFooter.module.css';

export function SiteFooter() {
  const locale = useLocale();
  const { credits, making, privacy } = useSiteText();
  return (
    <footer className={styles['footer']}>
      <ExternalLink href="https://github.com/borjapazr">GitHub</ExternalLink>
      <ExternalLink href="https://linkedin.com/in/borjapazr">LinkedIn</ExternalLink>
      <ExternalLink href="https://x.com/borjapazr">X</ExternalLink>
      <Link to="/$locale/making" params={{ locale }}>
        {making}
      </Link>
      <Link to="/$locale/privacy" params={{ locale }}>
        {privacy}
      </Link>
      <p className="note">
        {credits}{' '}
        <ExternalLink href="https://www.openstreetmap.org/copyright">© OpenStreetMap</ExternalLink>
      </p>
    </footer>
  );
}
