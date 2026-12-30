import { useEffect, useEffectEvent, useRef, useState } from 'react';

import { runBlueprint } from '../run-blueprint.ts';

import styles from './BlueprintStage.module.css';

/** The two sheets of the drawing, on canvases that nobody has used. */
function Sheets({ onLost }: Readonly<{ onLost: () => void }>) {
  const lines = useRef<HTMLCanvasElement>(null);
  const light = useRef<HTMLCanvasElement>(null);
  const lose = useEffectEvent(onLost);

  useEffect(() => {
    if (!lines.current || !light.current) return undefined;
    return runBlueprint({ lines: lines.current, light: light.current }, () => {
      lose();
    });
  }, []);

  return (
    <div className={styles['stage']} aria-hidden="true">
      <canvas ref={lines} className={styles['lines']} />
      <canvas ref={light} className={styles['light']} />
    </div>
  );
}

/** The living drawing behind every page. Decoration: everything it shows is also in the text. */
export function BlueprintStage() {
  /** How many times it has begun. When a phone takes the card away, what was drawn goes with it. */
  const [begins, setBegins] = useState(0);
  return (
    <Sheets
      key={begins}
      onLost={() => {
        setBegins((before) => before + 1);
      }}
    />
  );
}
