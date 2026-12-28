import type { SpotId } from '@bpaz/contracts';
import type { ReactNode } from 'react';

interface Chapter {
  readonly title: string;
  /** One paragraph, or several. */
  readonly text: string | readonly string[];
}

interface ChaptersProps<Id extends string> {
  readonly ids: readonly Id[];
  readonly sections: Readonly<Record<Id, Chapter>>;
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
  return ids.map((id) => (
    <section key={id} data-spot={spots?.[id]}>
      <h2 id={id}>{sections[id].title}</h2>
      {[sections[id].text].flat().map((paragraph) => (
        <p key={paragraph}>{write(paragraph)}</p>
      ))}
    </section>
  ));
}

/** What the list next to the page says of them. */
export const headingsOf = <Id extends string>({
  ids,
  sections,
}: Pick<ChaptersProps<Id>, 'ids' | 'sections'>) =>
  ids.map((id) => ({ id, text: sections[id].title }));
