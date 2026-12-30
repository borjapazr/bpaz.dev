import type { PlaceId } from '@bpaz/contracts';
import { useEffect, useRef, useState } from 'react';

import { stampsMemory } from './memories.ts';
import { useMemory } from './memory.ts';
import { Stamp, StampOutline } from './Stamp.tsx';

import styles from './PlaceStamp.module.css';

/** The time to arrive and look around. Who only passes by takes no stamp. */
const stay = 1300;
/** How much of its box has to be on the screen for somebody to see how it falls. */
const enough = 0.6;

/**
 * Where the place leaves its stamp. Its outline is there from the start, and the text goes round it. With the card
 * folded the visit counts all the same, and the stamp waits to fall until somebody opens it.
 */
export function PlaceStamp({ place }: Readonly<{ place: PlaceId }>) {
  const box = useRef<HTMLDivElement>(null);
  const isStamped = useMemory(stampsMemory).includes(place);
  const [isNew, setIsNew] = useState(false);
  const [isSeen, setIsSeen] = useState(false);
  useEffect(() => {
    if (stampsMemory.read().includes(place)) return;
    const timer = setTimeout(() => {
      setIsNew(true);
      stampsMemory.add(place);
    }, stay);
    const watch = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        setIsSeen(true);
        watch.disconnect();
      },
      { threshold: enough },
    );
    if (box.current) watch.observe(box.current);
    return () => {
      clearTimeout(timer);
      watch.disconnect();
    };
  }, [place]);
  const isFallen = isStamped && (isSeen || !isNew);
  return (
    <div ref={box} className={styles['box']}>
      {isFallen && !isNew ? null : <StampOutline id={place} isCovered={isFallen} />}
      {isFallen ? <Stamp id={place} isNew={isNew} /> : null}
    </div>
  );
}
