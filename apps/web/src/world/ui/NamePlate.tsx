import { placeTexts } from '@bpaz/content';
import { type Ref, useImperativeHandle, useRef } from 'react';

import { useLocale } from '../../shared/i18n/use-locale.ts';
import type { PlateOnScreen } from '../scene/pointing.ts';

import styles from './NamePlate.module.css';

export interface NamePlateHandle {
  show(plate: PlateOnScreen | null): void;
}

/**
 * The name of the place that is lit up, over it. It follows the camera, so it is moved by hand and
 * not by React. For whoever cannot see it, every place is in the list of the card.
 */
export function NamePlate({ ref }: Readonly<{ ref: Ref<NamePlateHandle> }>) {
  const locale = useLocale();
  const plate = useRef<HTMLDivElement>(null);
  useImperativeHandle(
    ref,
    () => ({
      show(next) {
        const { current } = plate;
        if (!current) return;
        current.dataset['shown'] = String(next !== null);
        if (!next) return;
        const { name } = placeTexts[locale][next.place];
        if (current.textContent !== name) current.textContent = name;
        current.style.translate = `${next.x.toFixed(1)}px ${next.y.toFixed(1)}px`;
      },
    }),
    [locale],
  );
  return <div ref={plate} className={styles['plate']} aria-hidden="true" data-shown="false" />;
}
