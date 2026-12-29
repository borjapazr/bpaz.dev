import { useHydrated } from '@tanstack/react-router';
import { type PointerEvent, type ReactNode, type Ref, useRef, useState } from 'react';

import { useSiteText } from '../../shared/i18n/use-locale.ts';
import { LineIcon } from '../../shared/ui/LineIcon.tsx';

import styles from './WorldCard.module.css';

interface WorldCardProps {
  readonly ref: Ref<HTMLElement>;
  readonly title: string;
  readonly isFolded: boolean;
  readonly onFold: (isFolded: boolean) => void;
  /** The way back to the card of the whole map. */
  readonly back?: ReactNode;
  readonly children: ReactNode;
  /** What stays in sight when the card is folded. */
  readonly footer?: ReactNode;
  /** It leaves the map free under it, so the map does not have to step aside for all of it. */
  readonly isShort?: boolean;
}

const swipe = 28;

/**
 * What a place has to say. Folded it is only its title, and the map has the screen for itself. On
 * a phone it is a sheet: it goes down and up with a finger too.
 */
export function WorldCard({
  ref,
  title,
  isFolded,
  onFold,
  back = null,
  children,
  footer = null,
  isShort = false,
}: WorldCardProps) {
  const { controls } = useSiteText().world;
  const from = useRef<number | null>(null);
  const isHydrated = useHydrated();
  /** What it says came with the page, or has come afterwards. Whoever opens an address reads from the first moment. */
  const [said, setSaid] = useState({ title, isNew: isHydrated });
  if (said.title !== title) setSaid({ title, isNew: true });

  function pull({ clientY }: PointerEvent) {
    if (from.current === null) return;
    const way = clientY - from.current;
    if (Math.abs(way) < swipe) return;
    from.current = null;
    onFold(way > 0);
  }

  return (
    <aside
      ref={ref}
      className={styles['card']}
      data-folded={isFolded}
      data-footer={footer !== null}
      data-short={isShort}
    >
      <header
        onPointerDown={({ pointerType, clientY }) => {
          if (pointerType === 'touch') from.current = clientY;
        }}
        onPointerMove={pull}
        onPointerUp={() => {
          from.current = null;
        }}
        onPointerCancel={() => {
          from.current = null;
        }}
      >
        {isFolded ? null : back}
        <h1>{title}</h1>
        <button
          type="button"
          aria-expanded={!isFolded}
          aria-label={isFolded ? controls.unfold : controls.fold}
          onClick={() => {
            onFold(!isFolded);
          }}
        >
          <LineIcon name="fold" />
        </button>
      </header>
      <div
        className={styles['body']}
        data-part="text"
        data-new={said.isNew}
        key={title}
        inert={isFolded}
      >
        {children}
      </div>
      {footer}
    </aside>
  );
}
