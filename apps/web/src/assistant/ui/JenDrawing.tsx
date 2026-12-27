import { type Action, type Drawing, type DrawingOf, type Surface } from '@bpaz/contracts';
import type { ReactNode } from 'react';

import { useSiteText } from '../../shared/i18n/use-locale.ts';
import { ExternalLink } from '../../shared/ui/ExternalLink.tsx';
import { LineIcon } from '../../shared/ui/LineIcon.tsx';

import styles from './JenDrawing.module.css';

interface Drawn<Name extends Drawing['component']> {
  readonly drawing: DrawingOf<Name>;
  /** What pressing something does: the same actions as every other button of the site. */
  readonly onAct: (action: Action) => void;
}

function Timeline({ drawing, onAct }: Drawn<'Timeline'>) {
  return (
    <ol className={styles['timeline']}>
      {drawing.stages.map(({ title, when, place }) => (
        <li key={title}>
          <button
            type="button"
            onClick={() => {
              onAct({ type: 'go-to-place', place });
            }}
          >
            {title}
          </button>
          <small>{when}</small>
        </li>
      ))}
    </ol>
  );
}

function Places({ drawing, onAct }: Drawn<'Places'>) {
  return (
    <ul className={styles['places']}>
      {drawing.places.map(({ place, name, text }) => (
        <li key={place}>
          <button
            type="button"
            onClick={() => {
              onAct({ type: 'go-to-place', place });
            }}
          >
            <strong>{name}</strong>
            <span>{text}</span>
            <LineIcon name="arrow" />
          </button>
        </li>
      ))}
    </ul>
  );
}

function Tour({ drawing, onAct }: Drawn<'Tour'>) {
  const { tour } = useSiteText().jen;
  const stops = drawing.stops.map(({ place }) => place);
  return (
    <div className={styles['tour']}>
      <ol>
        {drawing.stops.map(({ place, name }) => (
          <li key={place}>{name}</li>
        ))}
      </ol>
      <button
        type="button"
        onClick={() => {
          onAct({ type: 'start-tour', stops });
        }}
      >
        {tour.start}
        <small>{tour.stops(stops.length)}</small>
        <LineIcon name="arrow" />
      </button>
    </div>
  );
}

function Links({ drawing }: Drawn<'Links'>) {
  return (
    <ul className={styles['links']}>
      {drawing.links.map(({ title, text, href }) => (
        <li key={href}>
          {href.startsWith('/') ? (
            <a href={href}>{title}</a>
          ) : (
            <ExternalLink href={href}>{title}</ExternalLink>
          )}
          <span>{text}</span>
        </li>
      ))}
    </ul>
  );
}

function Toolbox({ drawing }: Drawn<'Toolbox'>) {
  return (
    <dl className={styles['toolbox']}>
      {drawing.tools.map(({ title, text }) => (
        <div key={title}>
          <dt>{title}</dt>
          <dd>{text}</dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * Draws a surface of A2UI with the pieces of this site. The catalogue is in `@bpaz/contracts`: what
 * is not there cannot be asked for, and nothing that arrives is ever run or taken as HTML.
 */
export function JenDrawing({
  surface,
  onAct,
}: Readonly<{ surface: Surface; onAct: (action: Action) => void }>): ReactNode {
  const [drawing] = surface.createSurface.components;
  switch (drawing.component) {
    case 'Timeline':
      return <Timeline drawing={drawing} onAct={onAct} />;
    case 'Places':
      return <Places drawing={drawing} onAct={onAct} />;
    case 'Tour':
      return <Tour drawing={drawing} onAct={onAct} />;
    case 'Links':
      return <Links drawing={drawing} onAct={onAct} />;
    case 'Toolbox':
      return <Toolbox drawing={drawing} onAct={onAct} />;
  }
}
