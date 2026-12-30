import type { Action, Citation } from '@bpaz/contracts';
import { Link, useRouter } from '@tanstack/react-router';
import { type MouseEvent, useCallback, useEffect, useRef, useState } from 'react';

import { useLocale, useSiteText } from '../../shared/i18n/use-locale.ts';
import { LineIcon, type LineIconName } from '../../shared/ui/LineIcon.tsx';
import { PotteryBorder } from '../../shared/ui/PotteryBorder.tsx';
import { useOnPhone } from '../../shared/ui/use-on-phone.ts';
import { veilThePage } from '../../shared/ui/veil.ts';
import { isOfTheSky, type Starter } from '../suggestions.ts';
import { keepAboveTheKeyboard } from './above-the-keyboard.ts';
import { AskField } from './AskField.tsx';
import { JenDrawing } from './JenDrawing.tsx';
import { Magpie, type Mood } from './Magpie.tsx';
import { Telling } from './Telling.tsx';
import { Thinking } from './Thinking.tsx';
import type { Message, Offered } from './use-conversation.ts';
import { useFollowing } from './use-following.ts';

import styles from './ConversationPanel.module.css';

/** What each thing that she offers is about, drawn. */
const drawingOf: Readonly<Record<Starter['about'], LineIconName>> = {
  him: 'person',
  place: 'pin',
  lesson: 'scroll',
  site: 'web',
  jen: 'nest',
  yours: 'plug',
  night: 'moon',
  day: 'sun',
  rain: 'rain',
  clear: 'sun',
};

interface ConversationPanelProps {
  readonly open: boolean;
  readonly messages: readonly Message[];
  readonly mood: Mood;
  readonly isAnswering: boolean;
  readonly suggestions: readonly Starter[];
  readonly onAsk: (question: string) => void;
  readonly onAct: (action: Action) => void;
  readonly onStartOver: () => void;
  readonly onClose: () => void;
}

/** What Jen and the visitor say. Over the bar on a computer; on a phone, a sheet with its own field. */
export function ConversationPanel({
  open,
  messages,
  mood,
  isAnswering,
  suggestions,
  onAsk,
  onAct,
  onStartOver,
  onClose,
}: ConversationPanelProps) {
  const locale = useLocale();
  const { jen } = useSiteText();
  const latest = messages.at(-1);
  /** The last answer that has been told to the end: what follows from it waits for that. */
  const [toldId, setToldId] = useState(0);
  const next = latest && toldId >= latest.id ? (latest.next ?? []) : [];
  const panel = useRef<HTMLDialogElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const talk = useRef<HTMLDivElement>(null);
  const written = useRef<HTMLDivElement>(null);
  const isSheet = useOnPhone();

  useEffect(() => {
    const dialog = panel.current;
    if (!open || !dialog) return;
    if (!isSheet) {
      // `show()` would take the focus away from the field of the bar
      dialog.open = true;
      return () => {
        dialog.close();
      };
    }
    const closeIfOutside = ({ target }: Event) => {
      // Inside, the target is always something of the sheet
      if (target === dialog) dialog.close();
    };
    dialog.showModal();
    dialog.addEventListener('click', closeIfOutside);
    // Not the field: the keyboard would cover what can be asked
    title.current?.focus();
    const unveil = veilThePage();
    const letGo = keepAboveTheKeyboard(dialog, styles['ground'] ?? '');
    return () => {
      letGo();
      unveil();
      dialog.removeEventListener('click', closeIfOutside);
      dialog.close();
    };
  }, [open, isSheet]);
  /** When a phone is turned it closes in one way and opens in the other, and that is not leaving. */
  const onClosed = () => {
    if (!panel.current?.open) onClose();
  };

  const asked = messages.reduce((last, { id, from }) => (from === 'visitor' ? id : last), 0);
  useFollowing(talk, written, asked);

  /** Nobody has said anything yet. */
  const isNew = messages.length === 0;
  return (
    <dialog ref={panel} className={styles['panel']} aria-label={jen.name} onClose={onClosed}>
      <div className={styles['perch']}>
        <Magpie mood={mood} />
      </div>
      <div className={styles['line']} aria-hidden="true" />
      <div className={styles['pottery']}>
        <PotteryBorder size="small" />
      </div>
      <header className={styles['header']} data-new={isNew}>
        {/* Her name is said once: when she says hello, and after that over what is being talked about */}
        <h2 ref={title} tabIndex={-1}>
          {isNew ? jen.hello : 'Jen'}
        </h2>
        {isNew ? null : (
          <button
            type="button"
            aria-label={jen.startOver}
            title={jen.startOver}
            onClick={onStartOver}
          >
            <LineIcon name="again" />
          </button>
        )}
        <button type="button" aria-label={jen.close} title={jen.close} onClick={onClose}>
          <LineIcon name="close" />
        </button>
      </header>
      <div ref={talk} className={styles['talk']}>
        <div ref={written} className={styles['written']}>
          <div role="log" aria-busy={isAnswering} className={styles['messages']}>
            {messages.map((message) => (
              <Said
                key={message.id}
                message={message}
                onLeave={onClose}
                onAct={onAct}
                onTold={setToldId}
              />
            ))}
          </div>
          {next.length > 0 ? (
            <ul className={styles['next']}>
              {next.map((question) => (
                <li key={question}>
                  <button
                    type="button"
                    onClick={() => {
                      onAsk(question);
                    }}
                  >
                    {question}
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
          {isNew ? (
            <div className={styles['welcome']}>
              <p className={styles['lead']}>{jen.lead}</p>
              <ul className={styles['suggestions']}>
                {suggestions.map(({ question, about }) => (
                  <li key={question}>
                    <button
                      type="button"
                      onClick={() => {
                        onAsk(question);
                      }}
                    >
                      <LineIcon name={drawingOf[about]} />
                      <strong className="pointed">{question}</strong>
                      <small>{jen.about[isOfTheSky(about) ? 'sky' : about]}</small>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </div>
      {isNew ? (
        <footer className={styles['doors']}>
          <Link to="/$locale/privacy" params={{ locale }} onClick={onClose}>
            <Door icon="nest" {...jen.keepsNothing} />
          </Link>
          <Link to="/$locale/connect" params={{ locale }} onClick={onClose}>
            <Door icon="plug" {...jen.bringYours} />
          </Link>
        </footer>
      ) : null}
      <div className={styles['field']}>
        <AskField isBusy={isAnswering} onAsk={onAsk} />
      </div>
    </dialog>
  );
}

interface DoorProps {
  readonly icon: LineIconName;
  readonly title: string;
  readonly text: string;
}

/** Something about her that has a page of its own: what it is about, drawn, and what it says in four words. */
function Door({ icon, title, text }: DoorProps) {
  return (
    <>
      <LineIcon name={icon} />
      <strong className="pointed">{title}</strong>
      <small>{text}</small>
    </>
  );
}

interface SaidProps {
  readonly message: Message;
  readonly onLeave: () => void;
  readonly onAct: (action: Action) => void;
  readonly onTold: (id: number) => void;
}

function Said({ message, onLeave, onAct, onTold }: SaidProps) {
  const { jen } = useSiteText();
  const { id, from, text, surface, offers = [], isUnfinished = false } = message;
  // His work and its place on the map may have the same name: two links that say the same are one
  const citations = (message.citations ?? []).filter(
    ({ title }, index, all) => all.findIndex((one) => one.title === title) === index,
  );
  const [isTold, setIsTold] = useState(from === 'visitor');
  const told = useCallback(() => {
    setIsTold(true);
    onTold(id);
  }, [id, onTold]);
  // When she has already told it, the sources are only where it comes from
  const isBrief = citations.every(({ excerpt }) => !excerpt);
  return (
    <div className={styles['said']} data-from={from}>
      {isUnfinished ? (
        <Thinking key={text} clue={text} />
      ) : from === 'visitor' ? (
        <p>{text}</p>
      ) : (
        <Telling text={text} onTold={told} />
      )}
      {surface && isTold ? <JenDrawing surface={surface} onAct={onAct} /> : null}
      {offers.length > 0 && isTold ? (
        <ul className={styles['ways']}>
          {offers.map(({ action, where }) => (
            <li key={JSON.stringify(action)}>
              <Offer action={action} where={where} onAct={onAct} />
            </li>
          ))}
        </ul>
      ) : null}
      {citations.length > 0 && isTold ? (
        <ul className={styles['sources']} aria-label={jen.sources} data-brief={isBrief}>
          {citations.map((citation) => (
            <li key={citation.id}>
              <Source citation={citation} onLeave={onLeave} />
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

/** Where she can take them. It says it when that is on the map, and not on a page. */
function Offer({ action, where, onAct }: Readonly<Offered & { onAct: (action: Action) => void }>) {
  const { jen, world } = useSiteText();
  const isOnTheMap = action.type !== 'open-page' && action.type !== 'open-article';
  return (
    <button
      type="button"
      onClick={() => {
        onAct(action);
      }}
    >
      <strong>{where ?? world.title}</strong>
      {isOnTheMap ? <small>{jen.onTheMap}</small> : null}
      <LineIcon name="arrow" />
    </button>
  );
}

function Source({ citation, onLeave }: Readonly<{ citation: Citation; onLeave: () => void }>) {
  const { jen } = useSiteText();
  const router = useRouter();
  const kind = Object.entries(jen.kinds).find(([id]) => citation.id.startsWith(`${id}:`))?.[1];
  const { title, href, excerpt } = citation;

  function open(event: MouseEvent) {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    onLeave();
    void router.navigate({ href });
  }

  return (
    <a href={href} onClick={open}>
      <strong>{title}</strong>
      {excerpt ? (
        <>
          <small>{kind}</small>
          <span>{excerpt}</span>
        </>
      ) : null}
    </a>
  );
}
