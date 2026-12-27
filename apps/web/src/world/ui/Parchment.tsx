import { festivalTexts, type NoteId, noteIds, parchmentTexts, secretTexts } from '@bpaz/content';
import { festivalIds, type SecretId, secretIds } from '@bpaz/contracts';
import { Link } from '@tanstack/react-router';
import { useEffect, useId, useRef } from 'react';

import { useLocale } from '../../shared/i18n/use-locale.ts';
import { wholeMap } from '../../shared/i18n/whole-map.ts';
import { LineIcon } from '../../shared/ui/LineIcon.tsx';

import styles from './Parchment.module.css';

/** A rose of the winds, as on the maps of when there was treasure. */
const petals = [0, 90, 180, 270].flatMap((turn) => [
  { turn, path: 'M50 50 43 40 50 3Z', isFull: true },
  { turn, path: 'M50 50 57 40 50 3Z', isFull: false },
  { turn: turn + 45, path: 'M50 50 45.500 41 50 19Z', isFull: true },
  { turn: turn + 45, path: 'M50 50 54.500 41 50 19Z', isFull: false },
]);

function RoseOfTheWinds() {
  return (
    <svg className={styles['rose']} viewBox="0 0 100 100" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="1.300">
        <circle cx="50" cy="50" r="36" />
        <circle cx="50" cy="50" r="31" strokeDasharray="1.500 3.370" />
        {petals.map(({ turn, path, isFull }) => (
          <path
            key={`${turn}${path}`}
            d={path}
            transform={`rotate(${turn} 50 50)`}
            fill={isFull ? 'currentColor' : 'none'}
          />
        ))}
      </g>
    </svg>
  );
}

function Go({
  search,
  children,
}: Readonly<{
  search: { secret?: SecretId; weather?: 'storm' };
  children: string;
}>) {
  const locale = useLocale();
  return (
    <Link
      className={styles['go']}
      to="/$locale/world/{-$place}"
      params={wholeMap(locale)}
      search={search}
      resetScroll={false}
    >
      {children}
      <LineIcon name="arrow" />
    </Link>
  );
}

/** What each note can show at once. */
function WayOf({ note }: Readonly<{ note: NoteId }>) {
  const locale = useLocale();
  const text = parchmentTexts[locale];
  if (note === 'weather') return <Go search={{ weather: 'storm' }}>{text.seeStorm}</Go>;
  if (note === 'night') {
    return (
      <Link
        className={styles['go']}
        to="/$locale/world/{-$place}"
        params={{ locale, place: 'lp45' }}
        search={{ moment: 'night', weather: 'clear' }}
        resetScroll={false}
      >
        {text.seeNight}
        <LineIcon name="arrow" />
      </Link>
    );
  }
  if (note !== 'year') return null;
  return (
    <ul>
      {festivalIds.map((festival) => (
        <li key={festival}>
          <Link
            to="/$locale/world/{-$place}"
            params={wholeMap(locale)}
            search={{ festival }}
            resetScroll={false}
          >
            {festivalTexts[locale][festival].name}
          </Link>
        </li>
      ))}
    </ul>
  );
}

interface ParchmentProps {
  readonly found: readonly SecretId[];
  readonly onClose: () => void;
  /** The old code, for who has no keyboard. */
  readonly onOldCode: () => void;
}

/**
 * Everything that the map hides. The riddles are in sight and the answers are on their back, so
 * nobody finds out what they did not want to know.
 */
export function Parchment({ found, onClose, onOldCode }: ParchmentProps) {
  const locale = useLocale();
  const text = parchmentTexts[locale];
  const secrets = secretTexts[locale];
  const scroll = useRef<HTMLDialogElement>(null);
  const title = useId();

  useEffect(() => {
    const dialog = scroll.current;
    if (!dialog) return;
    const closeIfOutside = ({ target }: Event) => {
      // Inside, the target is always something of the paper. The same as pressing Escape
      if (target === dialog) dialog.dispatchEvent(new Event('cancel', { cancelable: true }));
    };
    dialog.showModal();
    dialog.addEventListener('click', closeIfOutside);
    return () => {
      dialog.removeEventListener('click', closeIfOutside);
      dialog.close();
    };
  }, []);

  return (
    <dialog
      ref={scroll}
      className={styles['scroll']}
      aria-labelledby={title}
      onCancel={(event) => {
        // The address closes it: that way going back opens it again
        event.preventDefault();
        onClose();
      }}
    >
      <div className={styles['roll']} />
      <div className={styles['paper']}>
        <header>
          <h2 id={title}>{text.title}</h2>
          <button
            type="button"
            className={styles['close']}
            aria-label={text.close}
            title={text.close}
            onClick={onClose}
          >
            <LineIcon name="close" />
          </button>
        </header>
        <RoseOfTheWinds />
        <p className={styles['lead']}>{text.lead}</p>
        <p className={styles['still']}>{text.still}</p>
        <button
          type="button"
          className={styles['all']}
          onClick={() => {
            for (const one of scroll.current?.querySelectorAll('details') ?? []) one.open = true;
          }}
        >
          {text.turnAll}
        </button>
        <ol className={styles['secrets']}>
          {secretIds.map((id) => (
            <li key={id}>
              {found.includes(id) ? (
                <strong>
                  {secrets[id].name}
                  <span className={styles['found']}>{text.found}</span>
                </strong>
              ) : (
                <span className={styles['riddle']}>{secrets[id].riddle}</span>
              )}
              <details>
                <summary>{text.turn}</summary>
                <p>{secrets[id].how}</p>
                {id === 'konami' ? (
                  <button type="button" className={styles['go']} onClick={onOldCode}>
                    {text.doIt}
                  </button>
                ) : (
                  <Go search={{ secret: id }}>{text.take}</Go>
                )}
              </details>
            </li>
          ))}
        </ol>
        <h3>{text.notesTitle}</h3>
        <dl className={styles['notes']}>
          {noteIds.map((note) => (
            <div key={note}>
              <dt>{text.notes[note].title}</dt>
              <dd>
                {text.notes[note].text}
                <WayOf note={note} />
              </dd>
            </div>
          ))}
        </dl>
      </div>
      <div className={styles['roll']} />
    </dialog>
  );
}
