import { useSiteText } from '../../shared/i18n/use-locale.ts';

import styles from './LoadingSign.module.css';

/** The device has needed the memory of the map more than once. It says so, and leaves it for whoever wants to try again. */
export function LostSign({ onOpen }: Readonly<{ onOpen: () => void }>) {
  const { lost } = useSiteText().world;
  return (
    <div className={`${styles['sign']} ${styles['lost']}`}>
      <output>{lost.text}</output>
      <button type="button" onClick={onOpen}>
        {lost.open}
      </button>
    </div>
  );
}
