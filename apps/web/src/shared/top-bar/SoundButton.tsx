import { useSyncExternalStore } from 'react';

import { useSiteText } from '../i18n/use-locale.ts';
import { soundSwitch } from '../stage/sound-switch.ts';

import styles from '../theme/ThemeButton.module.css';

const subscribe = (listener: () => void) => soundSwitch.subscribe(listener);
const isOnNow = () => soundSwitch.isOn;
/** The server does not know who is coming. */
const alwaysOnAtFirst = () => true;

/** The sound of the map: on until somebody says no. */
export function SoundButton() {
  const { sound } = useSiteText().world;
  const isOn = useSyncExternalStore(subscribe, isOnNow, alwaysOnAtFirst);
  const label = isOn ? sound.off : sound.on;
  return (
    <button
      type="button"
      className={styles['button']}
      data-comes-out
      aria-label={label}
      title={label}
      onClick={() => {
        soundSwitch.toggle();
      }}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 9.5v5h3.500L12 18.500v-13L7.500 9.500Z" />
        <path
          d={
            isOn
              ? 'M15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11'
              : 'M16 9.500l5 5M21 9.500l-5 5'
          }
        />
      </svg>
    </button>
  );
}
