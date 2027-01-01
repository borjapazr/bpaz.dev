import type { SpotId } from '@bpaz/contracts';

import { planFile } from '../../shared/stage/plan-file.ts';

import styles from './Postcard.module.css';

/**
 * The place of a stage, for screens with no room for the drawing. It comes in as a plan, in ink, and the finger that moves
 * the page gives it its colours. The browser only asks for it if it is going to be seen, and once for both.
 */
export function Postcard({ of }: Readonly<{ of: SpotId }>) {
  return (
    <span className={styles['postcard']} aria-hidden="true">
      {(['ink', 'colour'] as const).map((layer) => (
        <img
          key={layer}
          className={styles[layer]}
          src={planFile(`close-ups/${of}.avif`)}
          alt=""
          width={1200}
          height={1200}
          loading="lazy"
          decoding="async"
        />
      ))}
    </span>
  );
}
