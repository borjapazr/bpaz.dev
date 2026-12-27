import type { Citation } from '@bpaz/contracts';
import { useRouter } from '@tanstack/react-router';
import { type MouseEvent, useEffect, useRef } from 'react';

import { useSiteText } from '../../shared/i18n/use-locale.ts';
import { LineIcon } from '../../shared/ui/LineIcon.tsx';
import { onPhone } from '../../shared/ui/on-phone.ts';
import { keepAboveTheKeyboard } from './above-the-keyboard.ts';
import { AskField } from './AskField.tsx';
import { Magpie, type Mood } from './Magpie.tsx';
import type { Message } from './use-conversation.ts';

import styles from './ConversationPanel.module.css';

interface ConversationPanelProps {
  readonly open: boolean;
  readonly messages: readonly Message[];
  readonly mood: Mood;
  readonly suggestions: readonly string[];
  readonly onAsk: (question: string) => void;
  readonly onStartOver: () => void;
  readonly onClose: () => void;
}

/** What Jen and the visitor say. Over the bar on a computer; on a phone, a sheet with its own field. */
export function ConversationPanel({
  open,
  messages,
  mood,
  suggestions,
  onAsk,
  onStartOver,
  onClose,
}: ConversationPanelProps) {
  const { jen } = useSiteText();
  const panel = useRef<HTMLDialogElement>(null);
  const title = useRef<HTMLHeadingElement>(null);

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
      <div className={styles['talk']}>
        <div role="log" className={styles['messages']}>
          {messages.map((message) => (
            <Said key={message.id} message={message} onLeave={onClose} />
          ))}
          {mood === 'thinking' ? <p className={styles['thinking']}>{jen.thinking}</p> : null}
        </div>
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
          </>
        ) : null}
      </div>
      <div className={styles['field']}>
        <AskField onAsk={onAsk} />
      </div>
    </dialog>
  );
}

function Said({ message, onLeave }: Readonly<{ message: Message; onLeave: () => void }>) {
  const { jen } = useSiteText();
  const said = useRef<HTMLDivElement>(null);
  useEffect(() => {
    said.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, []);
  return (
    <div ref={said} className={styles['said']} data-from={message.from}>
      <p>{message.text}</p>
      {message.citations.length > 0 ? (
        <ul aria-label={jen.sources}>
          {message.citations.map((citation) => (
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

  function open(event: MouseEvent) {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    onLeave();
    void router.navigate({ href: citation.href });
  }

  return (
    <a href={citation.href} onClick={open}>
      <strong>{citation.title}</strong>
      {kind ? <small>{kind}</small> : null}
      {citation.excerpt ? <span>{citation.excerpt}</span> : null}
    </a>
  );
}
