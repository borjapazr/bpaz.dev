import { useEffect, useRef } from 'react';

import { nextStep, oldCode } from '../domain/code.ts';

/** Listens to the arrows, and to two letters. Not while somebody is writing. */
export function useOldCode(onOpen: () => void): void {
  const done = useRef(0);
  useEffect(() => {
    const listen = ({ key, target }: KeyboardEvent) => {
      if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) return;
      done.current = nextStep(done.current, key);
      if (done.current < oldCode.length) return;
      done.current = 0;
      onOpen();
    };
    document.addEventListener('keydown', listen);
    return () => {
      document.removeEventListener('keydown', listen);
    };
  }, [onOpen]);
}
