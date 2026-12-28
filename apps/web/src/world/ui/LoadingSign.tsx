import type { SiteText } from '@bpaz/content';
import { useRouter } from '@tanstack/react-router';
import { useState } from 'react';

import { useSiteText } from '../../shared/i18n/use-locale.ts';

import styles from './LoadingSign.module.css';

/** How much of the country is here, in words. The last look has no number: nobody knows how long it is. */
export const progressIn = ({ loading, almost }: SiteText['world'], percent: number): string =>
  percent < 100 ? loading(percent) : almost;

/** The only thing that says that the map is on its way. Everything else keeps quiet until it is here. */
export function LoadingSign({ percent }: { readonly percent: number }) {
  const { world: text } = useSiteText();
  const { state } = useRouter();
  // Whoever comes from another page sees it go first. Whoever opens this one has nothing to wait for
  const [comesFromAPage] = useState(
    () =>
      state.resolvedLocation !== undefined &&
      state.resolvedLocation.pathname !== state.location.pathname,
  );
  return (
    <div className={styles['sign']} data-late={comesFromAPage}>
      <progress
        className="visually-hidden"
        max={100}
        value={percent}
        aria-label={text.title}
        aria-valuetext={progressIn(text, percent)}
      />
      <span aria-hidden="true">{progressIn(text, percent)}</span>
      <span className={styles['track']} aria-hidden="true">
        <i style={{ scale: `${percent / 100} 1` }} />
      </span>
    </div>
  );
}
