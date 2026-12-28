import type { SiteText } from '@bpaz/content';

import { useSiteText } from '../../shared/i18n/use-locale.ts';

import styles from './LoadingSign.module.css';

/** How much of the country is here, in words. The last look has no number: nobody knows how long it is. */
export const progressIn = ({ loading, almost }: SiteText['world'], percent: number): string =>
  percent < 100 ? loading(percent) : almost;

/** The only thing that says that the map is on its way. Everything else keeps quiet until it is here. */
export function LoadingSign({ percent }: { readonly percent: number }) {
  const { world: text } = useSiteText();
  return (
    <div className={styles['sign']}>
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
