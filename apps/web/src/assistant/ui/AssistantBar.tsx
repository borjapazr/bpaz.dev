import type { Action, Answer } from '@bpaz/contracts';
import { Link, useMatch, useRouter } from '@tanstack/react-router';
import { type FormEvent, useState } from 'react';

import { useLocale, useSiteText } from '../../shared/i18n/use-locale.ts';
import { setTheme } from '../../shared/theme/theme.ts';
import { BrushLink } from '../../shared/ui/BrushLink.tsx';
import { addressOfAction } from '../address-of-action.ts';
import { askJen } from '../ask-jen.ts';
import { Magpie } from './Magpie.tsx';

import styles from './AssistantBar.module.css';

type Mood = 'calm' | 'thinking' | 'talking';

export function AssistantBar() {
  const locale = useLocale();
  const router = useRouter();
  // In the world the card is on the right, so Jen moves to the other end of the bar
  const inWorld = useMatch({ from: '/$locale/world/{-$place}', shouldThrow: false }) !== undefined;
  const { jen, navigation } = useSiteText();
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [mood, setMood] = useState<Mood>('calm');

  function act(action: Action) {
    if (action.type === 'set-theme') setTheme(action.theme);
    const href = addressOfAction(action, locale, router.state.location.pathname);
    if (href !== null) void router.navigate({ href });
  }

  async function ask(event: FormEvent) {
    event.preventDefault();
    const text = question.trim();
    if (text.length < 2 || mood === 'thinking') return;
    setMood('thinking');
    setAnswer({ text: jen.thinking, citations: [], source: 'search' });
    const reply = await askJen({ question: text, locale, path: router.state.location.pathname });
    setAnswer(reply);
    setQuestion('');
    setMood('talking');
    if (reply.action) act(reply.action);
    setTimeout(() => {
      setMood('calm');
    }, 1200);
  }

  return (
    <nav
      className={styles['bar']}
      aria-label={navigation.label}
      data-jen={inWorld ? 'start' : 'end'}
    >
      <button
        type="button"
        className={styles['jen']}
        data-mood={mood}
        aria-label={jen.name}
        onClick={() => {
          setAnswer(answer ? null : { text: jen.tap, citations: [], source: 'search' });
        }}
      >
        <Magpie />
      </button>
      <div className={styles['bubble']} aria-live="polite" hidden={answer === null}>
        {answer ? <p>{answer.text}</p> : null}
        {answer && answer.citations.length > 0 ? (
          <ul>
            {answer.citations.map((citation) => (
              <li key={citation.id}>
                <a
                  href={citation.href}
                  onClick={(event) => {
                    event.preventDefault();
                    setAnswer(null);
                    void router.navigate({ href: citation.href });
                  }}
                >
                  {citation.title}
                </a>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      <form
        className={styles['form']}
        onSubmit={(event) => {
          void ask(event);
        }}
      >
        <input
          value={question}
          maxLength={400}
          autoComplete="off"
          aria-label={jen.placeholder}
          placeholder={jen.placeholder}
          onChange={(event) => {
            setQuestion(event.target.value);
          }}
        />
        <button type="submit" aria-label={jen.send}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 12h15M13 6l6 6-6 6" />
          </svg>
        </button>
      </form>
      <div className={styles['pages']}>
        <Link to="/$locale" params={{ locale }} activeOptions={{ exact: true }}>
          {navigation.home}
        </Link>
        <Link to="/$locale/writing" params={{ locale }}>
          {navigation.writing}
        </Link>
        <Link to="/$locale/about" params={{ locale }}>
          {navigation.about}
        </Link>
        <BrushLink size="small" to="/$locale/world/{-$place}" params={{ locale }}>
          <span className={styles['long']}>{navigation.world}</span>
          <span className={styles['short']}>{navigation.worldShort}</span>
        </BrushLink>
      </div>
    </nav>
  );
}
