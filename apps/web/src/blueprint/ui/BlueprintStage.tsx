import { useEffect, useRef } from 'react';

import { runBlueprint } from '../run-blueprint.ts';

import styles from './BlueprintStage.module.css';

/** The living drawing behind every page. Decoration: everything it shows is also in the text. */
export function BlueprintStage() {
  const lines = useRef<HTMLCanvasElement>(null);
  const light = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!lines.current || !light.current) return undefined;
    return runBlueprint({ lines: lines.current, light: light.current });
  }, []);

  return (
    <div className={styles['stage']} aria-hidden="true">
      <canvas ref={lines} className={styles['lines']} />
      <canvas ref={light} className={styles['light']} />
    </div>
  );
}
