import { repository } from '@bpaz/content';
import { useEffect, useRef, useState } from 'react';

import { useSiteText } from '../i18n/use-locale.ts';
import { askVersion } from '../stage/ask-version.ts';
import { ExternalLink } from './ExternalLink.tsx';

import styles from './SiteVersion.module.css';

/** Which version this is, with what it brought. Only who gets to the end of a page asks for it, and it has its room before. */
export function SiteVersion() {
  const { footer } = useSiteText();
  const room = useRef<HTMLSpanElement>(null);
  const [version, setVersion] = useState<string | null>(null);

  useEffect(() => {
    const watch = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        watch.disconnect();
        void askVersion().then(setVersion);
      },
      { rootMargin: '400px' },
    );
    if (room.current) watch.observe(room.current);
    return () => {
      watch.disconnect();
    };
  }, []);

  return (
    <span ref={room} className={styles['version']}>
      {version ? (
        <>
          {'· '}
          <ExternalLink href={`${repository}/releases/tag/v${version}`}>
            v{version}
            <span className="visually-hidden"> {footer.news}</span>
          </ExternalLink>
        </>
      ) : null}
    </span>
  );
}
