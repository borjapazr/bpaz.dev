import { type ArticleSummary, placeTexts } from '@bpaz/content';
import { type Ref, useImperativeHandle, useRef } from 'react';

import { useLocale, useSiteText } from '../../shared/i18n/use-locale.ts';
import type { PlateOnScreen, Target } from '../scene/pointing.ts';

import styles from './NamePlate.module.css';

export interface NamePlateHandle {
  show(plate: PlateOnScreen | null): void;
}

interface NamePlateProps {
  readonly ref: Ref<NamePlateHandle>;
  readonly articles: readonly ArticleSummary[];
}

const margin = 12;

/**
 * The name of the place or of the article that is lit up, over it. It follows the camera, so it is moved by hand and
 * not by React. For whoever cannot see it, every place is in the list of the card.
 */
export function NamePlate({ ref, articles }: NamePlateProps) {
  const locale = useLocale();
  const { buoys } = useSiteText().world;
  const plate = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => {
    const nameOf = (target: Target) => {
      if (!('buoy' in target)) return placeTexts[locale][target.place].name;
      const article = articles.find(({ slug }) => slug === target.buoy.article);
      return article?.title ?? buoys.waiting;
    };
    return {
      show(next) {
        const { current } = plate;
        if (!current) return;
        current.dataset['shown'] = String(next !== null);
        if (!next) return;
        const name = nameOf(next.target);
        if (current.textContent !== name) current.textContent = name;
        // At the edge of the screen the plate stays inside, and its leg still says where
        const half = current.offsetWidth / 2 + margin;
        const x = Math.min(innerWidth - half, Math.max(half, next.x));
        current.style.translate = `${x.toFixed(1)}px ${next.y.toFixed(1)}px`;
        current.style.setProperty('--leg', `${(next.x - x).toFixed(1)}px`);
      },
    };
  }, [articles, buoys, locale]);
  return <div ref={plate} className={styles['plate']} aria-hidden="true" data-shown="false" />;
}
