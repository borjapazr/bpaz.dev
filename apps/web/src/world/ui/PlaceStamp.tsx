import type { PlaceId } from '@bpaz/contracts';
import { useEffect, useState } from 'react';

import { stampsMemory } from './memories.ts';
import { useMemory } from './memory.ts';
import { Stamp } from './Stamp.tsx';

import styles from './PlaceStamp.module.css';

/** The time to arrive and look around. Who only passes by takes no stamp. */
const stay = 1300;

/** The box where the place leaves its stamp. It is there from the start, and the text goes round it. */
export function PlaceStamp({ place }: Readonly<{ place: PlaceId }>) {
  const isStamped = useMemory(stampsMemory).includes(place);
  const [isNew, setIsNew] = useState(false);
  useEffect(() => {
    if (stampsMemory.read().includes(place)) return;
    const timer = setTimeout(() => {
      setIsNew(true);
      stampsMemory.add(place);
    }, stay);
    return () => {
      clearTimeout(timer);
    };
  }, [place]);
  return (
    <div className={styles['box']}>{isStamped ? <Stamp id={place} isNew={isNew} /> : null}</div>
  );
}
