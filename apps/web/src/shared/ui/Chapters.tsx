import type { SpotId } from '@bpaz/contracts';
import type { ReactNode } from 'react';

import styles from './Chapters.module.css';

interface ChaptersProps<Id extends string> {
  readonly ids: readonly Id[];
  readonly sections: Readonly<Record<Id, { readonly title: string; readonly text: string }>>;
  /** What the light of the drawing looks for while each one is read. */
  readonly spots?: Partial<Readonly<Record<Id, SpotId>>>;
  /** How each text is written, if it has something more than words. */
  readonly write?: (text: string) => ReactNode;
}

const asItIs = (text: string) => text;

/** Short chapters of a page that explains something, each with its own address inside it. */
export function Chapters<Id extends string>({
  ids,
  sections,
  spots,
  write = asItIs,
}: ChaptersProps<Id>) {
  return (
    <div className={styles['chapters']} data-spots="read">
      {ids.map((id) => (
        <section key={id} id={id} data-spot={spots?.[id]}>
          <h2>{sections[id].title}</h2>
          <p>{write(sections[id].text)}</p>
        </section>
      ))}
    </div>
  );
}
