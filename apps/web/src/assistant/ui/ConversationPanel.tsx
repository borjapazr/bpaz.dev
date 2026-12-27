import type { Action, Citation } from '@bpaz/contracts';
import { Link, useRouter } from '@tanstack/react-router';
import { type MouseEvent, useEffect, useRef } from 'react';

import { useLocale, useSiteText } from '../../shared/i18n/use-locale.ts';
import { LineIcon } from '../../shared/ui/LineIcon.tsx';
import { onPhone } from '../../shared/ui/on-phone.ts';
import { keepAboveTheKeyboard } from './above-the-keyboard.ts';
import { AskField } from './AskField.tsx';
import { JenDrawing } from './JenDrawing.tsx';
import { Magpie, type Mood } from './Magpie.tsx';
import { Thinking } from './Thinking.tsx';
import type { Message } from './use-conversation.ts';

import styles from './ConversationPanel.module.css';

interface ConversationPanelProps {
  readonly open: boolean;
  readonly messages: readonly Message[];
  readonly mood: Mood;
  readonly isAnswering: boolean;
  readonly suggestions: readonly string[];
  readonly onAsk: (question: string) => void;
  readonly onAct: (action: Action) => void;
  readonly onStartOver: () => void;
  readonly onClose: () => void;
}

/** Between the question and the top, once it has gone up. */
const margin = 14;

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
  const { jen, privacy } = useSiteText();
  const next = messages.at(-1)?.next ?? [];
  const panel = useRef<HTMLDialogElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const talk = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const dialog = panel.current;
    if (!open || !dialog) return;
    if (!onPhone()) {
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
    const letGo = keepAboveTheKeyboard(dialog);
    return () => {
      letGo();
      dialog.removeEventListener('click', closeIfOutside);
      dialog.close();
    };
  }, [open]);

  // It grows while she talks: the end has to be seen, but not at the price of losing the question
  useEffect(() => {
    const box = messages.length > 0 ? talk.current : null;
    const questions = box?.querySelectorAll<HTMLElement>('[data-from="visitor"]');
    const last = questions?.[questions.length - 1];
    if (box && last) {
      box.scrollTo({ top: last.offsetTop - box.offsetTop - margin, behavior: 'smooth' });
    }
  }, [messages]);

  return (
    <dialog ref={panel} className={styles['panel']} aria-label={jen.name} onClose={onClose}>
      <div className={styles['perch']}>
        <Magpie mood={mood} />
      </div>
      <header className={styles['header']}>
        <h2 ref={title} tabIndex={-1}>
          Jen
        </h2>
        {messages.length > 0 ? (
          <button
            type="button"
            aria-label={jen.startOver}
            title={jen.startOver}
            onClick={onStartOver}
          >
            <LineIcon name="again" />
          </button>
        ) : null}
        <button type="button" aria-label={jen.close} title={jen.close} onClick={onClose}>
          <LineIcon name="close" />
        </button>
      </header>
      <div ref={talk} className={styles['talk']}>
        <div role="log" aria-busy={isAnswering} className={styles['messages']}>
          {messages.map((message) => (
            <Said key={message.id} message={message} onLeave={onClose} onAct={onAct} />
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
        {messages.length === 0 ? (
          <>
            <p className={styles['hello']}>{jen.hello}</p>
            <ul className={styles['suggestions']}>
              {suggestions.map((question) => (
                <li key={question}>
                  <button
                    type="button"
                    onClick={() => {
                      onAsk(question);
                    }}
                  >
                    {question}
                    <LineIcon name="arrow" />
                  </button>
                </li>
              ))}
            </ul>
            <p className={styles['keeps']}>
              {jen.keepsNothing}{' '}
              <Link to="/$locale/privacy" params={{ locale }} onClick={onClose}>
                {privacy}
              </Link>
            </p>
          </>
        ) : null}
      </div>
      <div className={styles['field']}>
        <AskField isBusy={isAnswering} onAsk={onAsk} />
      </div>
    </dialog>
  );
}

interface SaidProps {
  readonly message: Message;
  readonly onLeave: () => void;
  readonly onAct: (action: Action) => void;
}

function Said({ message, onLeave, onAct }: SaidProps) {
  const { jen } = useSiteText();
  const { from, text, citations = [], surface, isUnfinished = false } = message;
  // When she has already told it, the sources are only where it comes from
  const isBrief = citations.every(({ excerpt }) => !excerpt);
  return (
    <div className={styles['said']} data-from={from}>
      {isUnfinished ? <Thinking key={text} clue={text} /> : <p>{text}</p>}
      {surface ? <JenDrawing surface={surface} onAct={onAct} /> : null}
      {citations.length > 0 ? (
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
