import type { CircledPage } from '@bpaz/content';
import type { SpotId } from '@bpaz/contracts';
import type { ReactNode } from 'react';

import { Circled } from './Circled.tsx';
import { PartTitle } from './PartTitle.tsx';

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
  /** The page whose words have a circle round them, if it has any. */
  readonly circled?: CircledPage;
  /** How each text is written, if it has something more than words. */
  readonly write?: (text: string) => ReactNode;
}

/** Short chapters of a page that explains something, each with its own address inside it. */
export function Chapters<Id extends string>({
  ids,
  sections,
  spots,
  circled,
  write,
}: ChaptersProps<Id>) {
  return ids.map((id) => (
    <section key={id} data-spot={spots?.[id]}>
      <PartTitle id={id}>{sections[id].title}</PartTitle>
      {[sections[id].text].flat().map((paragraph) => (
        <p key={paragraph}>
          {circled ? (
            <Circled of={circled}>{paragraph}</Circled>
          ) : (
            (write?.(paragraph) ?? paragraph)
          )}
        </p>
      ))}
    </section>
  ));
}
