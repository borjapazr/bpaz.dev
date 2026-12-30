import { festivalTexts, type NoteId, noteIds, parchmentTexts, secretTexts } from '@bpaz/content';
import { festivalIds, type SecretId, secretIds } from '@bpaz/contracts';
import { Link } from '@tanstack/react-router';
import { type CSSProperties, useEffect, useId, useRef, useState } from 'react';

import { useLocale } from '../../shared/i18n/use-locale.ts';
import { wholeMap } from '../../shared/i18n/whole-map.ts';
import { LineIcon } from '../../shared/ui/LineIcon.tsx';
import { veilThePage } from '../../shared/ui/veil.ts';
import { tornEdge } from '../domain/torn-edge.ts';
import { ScrollRod } from './ScrollRod.tsx';
import { SecretDrawing } from './SecretDrawing.tsx';

import styles from './Parchment.module.css';

/** What the style sheet needs to know about one paper. */
declare module 'react' {
  interface CSSProperties {
    '--torn'?: string;
    '--torn-inside'?: string;
    '--lean'?: string;
  }
}

/** The paper and each of its cards were torn by hand, so no two edges are the same. */
const tornSheet: CSSProperties = {
  '--torn': tornEdge(3, { across: 26, down: 150, bite: 15 }),
  '--torn-inside': tornEdge(4, { across: 26, down: 150, bite: 13, inset: 5 }),
};
const edges = secretIds.map((_, index): CSSProperties => ({
  '--torn': tornEdge(index * 2 + 11, { across: 26, down: 34, bite: 6 }),
  '--torn-inside': tornEdge(index * 2 + 12, { across: 26, down: 34, bite: 5, inset: 2.5 }),
  '--lean': `${(((index * 37) % 9) - 4) * 0.2}deg`,
}));

const numerals = [
  [40, 'XL'],
  [10, 'X'],
  [9, 'IX'],
  [5, 'V'],
  [4, 'IV'],
  [1, 'I'],
] as const;
function roman(value: number): string {
  const next = numerals.find(([worth]) => worth <= value);
  return next ? next[1] + roman(value - next[0]) : '';
}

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

/** What was drawn under the letters: a coast, its soundings and the way to a cross. */
function OldChart() {
  return (
    <svg className={styles['chart']} viewBox="0 0 900 300" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="1.600">
        <path d="M-10 96Q60 70 92 104 118 132 96 158 70 184 112 204 150 218 138 252 128 286 190 296 240 302 262 320" />
        <path
          d="M-10 108Q54 84 80 110 102 134 82 160 58 190 98 214 136 230 124 262 118 296 170 310"
          opacity=".5"
        />
        <path d="M-10 120Q48 98 68 118 86 138 68 164 48 196 84 224 120 244 110 276" opacity=".25" />
        <path d="M910 40Q846 60 852 98 860 128 824 140 792 150 800 186 808 214 910 226" />
        <path
          d="M910 54Q862 72 866 102 872 138 836 152 808 162 816 186 824 202 910 212"
          opacity=".5"
        />
      </g>
      <path
        d="M150 236C230 170 300 262 392 214S520 120 596 166 668 190 696 116"
        fill="none"
        stroke="#a4452f"
        strokeWidth="4"
        strokeDasharray="3 13"
        strokeLinecap="round"
      />
      <path
        d="M682 84 714 116M714 84 682 116"
        stroke="#a4452f"
        strokeWidth="7"
        strokeLinecap="round"
      />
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
  const [turned, setTurned] = useState<ReadonlySet<SecretId>>(new Set());
  const turn = (id: SecretId) => {
    setTurned((before) => {
      const next = new Set(before);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  };

  useEffect(() => {
    const dialog = scroll.current;
    if (!dialog) return;
    const closeIfOutside = ({ target }: Event) => {
      // Inside, the target is always something of the paper. The same as pressing Escape
      if (target === dialog) dialog.dispatchEvent(new Event('cancel', { cancelable: true }));
    };
    dialog.showModal();
    const unveil = veilThePage();
    dialog.addEventListener('click', closeIfOutside);
    return () => {
      unveil();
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
      <ScrollRod end="top" />
      <div className={styles['sheet']} style={tornSheet}>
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
          <OldChart />
          <p className={styles['lead']}>{text.lead}</p>
          <p className={styles['still']}>{text.still}</p>
          <button
            type="button"
            className={styles['all']}
            onClick={() => {
              setTurned(new Set(secretIds));
            }}
          >
            {text.turnAll}
          </button>
          <ol className={styles['secrets']}>
            {secretIds.map((id, index) => (
              <li
                key={id}
                data-found={found.includes(id)}
                data-turned={turned.has(id)}
                style={edges[index]}
              >
                <div className={styles['front']}>
                  <span className={styles['number']} aria-hidden="true">
                    {roman(index + 1)}
                  </span>
                  <SecretDrawing id={id} />
                  {found.includes(id) ? (
                    <>
                      <span className={styles['seal']}>
                        <LineIcon name="tick" />
                        <span>{text.found}</span>
                      </span>
                      <strong>{secrets[id].name}</strong>
                    </>
                  ) : (
                    <span className={styles['riddle']}>{secrets[id].riddle}</span>
                  )}
                  <button
                    type="button"
                    className={styles['turn']}
                    onClick={() => {
                      turn(id);
                    }}
                  >
                    {text.turn}
                  </button>
                </div>
                <div className={styles['back']}>
                  <p>{secrets[id].how}</p>
                  {id === 'konami' ? (
                    <button type="button" className={styles['go']} onClick={onOldCode}>
                      {text.doIt}
                    </button>
                  ) : (
                    <Go search={{ secret: id }}>{text.take}</Go>
                  )}
                  <button
                    type="button"
                    className={styles['turn']}
                    onClick={() => {
                      turn(id);
                    }}
                  >
                    {text.turnBack}
                  </button>
                </div>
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
      </div>
      <ScrollRod end="bottom" />
    </dialog>
  );
}
