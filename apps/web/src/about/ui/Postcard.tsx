import type { SpotId } from '@bpaz/contracts';

import styles from './Postcard.module.css';

/**
 * The place of a stage in colour, for screens with no room for the drawing. It opens like the light
 * of the lighthouse while its stage is read. The browser only asks for it if it is going to be seen.
 */
export function Postcard({ of }: Readonly<{ of: SpotId }>) {
  return (
    <img
      className={styles['postcard']}
      src={`/blueprint/close-ups/${of}.avif`}
      alt=""
      width={1200}
      height={1200}
      loading="lazy"
      decoding="async"
    />
  );
}
