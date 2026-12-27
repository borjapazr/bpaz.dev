import { LanguageMenu } from '../../shared/i18n/LanguageMenu.tsx';
import { useSiteText } from '../../shared/i18n/use-locale.ts';
import { ThemeButton } from '../../shared/theme/ThemeButton.tsx';
import { ExternalLink } from '../../shared/ui/ExternalLink.tsx';

import styles from './SiteFooter.module.css';

export function SiteFooter() {
  const { credits } = useSiteText();
  return (
    <footer className={styles['footer']}>
      <ExternalLink href="https://github.com/borjapazr">GitHub</ExternalLink>
      <ExternalLink href="https://linkedin.com/in/borjapazr">LinkedIn</ExternalLink>
      <ExternalLink href="https://x.com/borjapazr">X</ExternalLink>
      <ThemeButton />
      <LanguageMenu />
      <p className="note">
        {credits}{' '}
        <ExternalLink href="https://www.openstreetmap.org/copyright">© OpenStreetMap</ExternalLink>
      </p>
    </footer>
  );
}
