import { type ArticleSummary, placeTexts } from '@bpaz/content';
import { type Ref, useImperativeHandle, useRef } from 'react';

import { useLocale } from '../../shared/i18n/use-locale.ts';
import type { PlateOnScreen, Target } from '../scene/camera/pointing.ts';

import styles from './NamePlate.module.css';

export interface NamePlateHandle {
  show(plate: PlateOnScreen | null): void;
}

interface NamePlateProps {
  readonly ref: Ref<NamePlateHandle>;
  readonly articles: readonly ArticleSummary[];
}

const margin = 12;
/** The same in every language. */
const networkNames = { github: 'GitHub', linkedin: 'LinkedIn', x: 'X' } as const;

/**
 * The name of the place or of the article that is lit up, over it. It follows the camera, so it is moved by hand and
 * not by React. For whoever cannot see it, every place is in the list of the card.
 */
export function NamePlate({ ref, articles }: NamePlateProps) {
  const locale = useLocale();
  const plate = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => {
    const nameOf = (target: Target) => {
      if ('network' in target) return networkNames[target.network];
      if ('place' in target) return placeTexts[locale][target.place].name;
      const article = articles.find(({ slug }) => slug === target.buoy.article);
      return article?.title ?? '';
    };
    return {
      show(next) {
        const { current } = plate;
        if (!current) return;
        // It is told in each drawing, and writing the same thing makes the page look at its styles again
        const isShown = String(next !== null);
        if (current.dataset['shown'] !== isShown) current.dataset['shown'] = isShown;
        if (!next) return;
        const name = nameOf(next.target);
        if (current.textContent !== name) current.textContent = name;
        // At the edge of the screen, or next to the card, the plate stays whole, and its leg still says where
        const half = current.offsetWidth / 2 + margin;
        const x = Math.min(next.end - half, Math.max(half, next.x));
        current.style.translate = `${x.toFixed(1)}px ${next.y.toFixed(1)}px`;
        current.style.setProperty('--leg', `${(next.x - x).toFixed(1)}px`);
      },
    };
  }, [articles, locale]);
  return <div ref={plate} className={styles['plate']} aria-hidden="true" data-shown="false" />;
}
