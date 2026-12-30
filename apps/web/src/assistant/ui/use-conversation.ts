import {
  type Action,
  type Answer,
  type Citation,
  rememberedTurns,
  type Surface,
} from '@bpaz/contracts';
import { useRouter } from '@tanstack/react-router';
import { useRef, useState } from 'react';

import { useLocale, useSiteText } from '../../shared/i18n/use-locale.ts';
import { mapRemote } from '../../shared/stage/map-remote.ts';
import { setTheme } from '../../shared/theme/theme.ts';
import { addressOfAction } from '../address-of-action.ts';
import { bringNotes } from '../bring-notes.ts';
import { isDoneByHerself } from '../by-herself.ts';
import type { Mood } from './Magpie.tsx';

/** Something that she can do, and the name of where it leads, if it has one. */
export interface Offered {
  readonly action: Action;
  readonly where: string | null;
}

export interface Message {
  readonly id: number;
  readonly from: 'visitor' | 'jen';
  readonly text: string;
  readonly citations?: readonly Citation[];
  readonly surface?: Surface | undefined;
  /** What could be asked next. */
  readonly next?: readonly string[];
  /** Where she can take them. Nothing moves until they press. */
  readonly offers?: readonly Offered[];
  /** She is still at it, and `text` is only what she is looking for, if it is known. */
  readonly isUnfinished?: boolean;
}

/** She goes on talking for a while: what is written comes a bit behind what is known. */
const talkingTime = (text: string) => Math.min(5200, 1200 + text.length * 7);
const longestRemembered = 900;

/** Pairs of question and answer, as the assistant wants them. Nothing of this leaves the page. */
function turnsIn(messages: readonly Message[]) {
  return messages
    .flatMap(({ from, text }, index) => {
      const answer = messages[index + 1];
      return from === 'visitor' && answer?.from === 'jen'
        ? [{ question: text, answer: answer.text.slice(0, longestRemembered) }]
        : [];
    })
    .slice(-rememberedTurns);
}

/** A tour that is drawn has its own button. */
const isDrawn = (action: Action, surface: Surface | undefined): boolean =>
  action.type === 'start-tour' && surface?.createSurface.components[0].component === 'Tour';

/** What has been said, and what Jen does about it. `onAction` gets what she did and what she said. */
export function useConversation(onAction: (action: Action, said: string | null) => void) {
  const locale = useLocale();
  const router = useRouter();
  const { jen } = useSiteText();
  const [messages, setMessages] = useState<readonly Message[]>([]);
  const [mood, setMood] = useState<Mood>('calm');
  const [isAnswering, setAnswering] = useState(false);
  /** Also what was said before beginning again: she does not offer it any more. */
  const [asked, setAsked] = useState<readonly string[]>([]);
  const last = useRef(0);
  const [firstTalk] = useState(() => new AbortController());
  const leaving = useRef(firstTalk);

  function say(message: Omit<Message, 'id'>): number {
    last.current++;
    const id = last.current;
    setMessages((before) => [...before, { ...message, id }]);
    return id;
  }

  function change(id: number, to: Omit<Message, 'id' | 'from'>) {
    setMessages((before) =>
      before.map((message) => (message.id === id ? { id, from: 'jen', ...to } : message)),
    );
  }

  /** Done when the visitor can see it. */
  async function act(action: Action, said: string | null = null): Promise<void> {
    if (action.type === 'set-theme') setTheme(action.theme);
    const { pathname, searchStr } = router.state.location;
    const href = addressOfAction(action, locale, pathname, searchStr);
    onAction(action, said);
    if (href !== null) await router.navigate({ href });
    if (action.type === 'move-map') mapRemote.ask({ move: action.how });
    if (action.type === 'celebrate') mapRemote.ask({ fireworks: true });
  }

  /** One after another: the second one may depend on where the first one has taken them. */
  async function actInOrder([first, ...others]: readonly Action[], said: string): Promise<void> {
    if (!first) return;
    await act(first, said);
    for (const other of others) {
      // eslint-disable-next-line no-await-in-loop
      await act(other, said);
    }
  }

  /** Null when she is busy, or when nobody waited for her. */
  async function ask(question: string): Promise<Answer | null> {
    if (isAnswering) return null;
    setAnswering(true);
    setMood('thinking');
    const history = turnsIn(messages);
    say({ from: 'visitor', text: question });
    setAsked((before) => [...before, question]);
    const answerId = say({ from: 'jen', text: '', isUnfinished: true });
    const path = router.state.location.pathname;
    const { signal } = leaving.current;
    const notes = await bringNotes().catch(() => null);
    if (signal.aborted) return null;
    if (!notes) {
      // The network went away before she had anything to look at
      change(answerId, { text: jen.nothing });
      setAnswering(false);
      setMood('calm');
      return { text: jen.nothing, citations: [], source: 'search' };
    }
    const { askJen, orderIn, whereItLeads } = notes;
    for await (const step of askJen({ question, locale, path, history }, signal)) {
      if (signal.aborted) return null;
      if (step.type === 'looking-for') {
        change(answerId, { text: jen.searching(step.words), isUnfinished: true });
      } else if (step.type === 'text') {
        setMood('talking');
        change(answerId, { text: step.text });
      } else {
        const { citations, surface, next = [], action, also = [] } = step.answer;
        const situation = { pathname: path, isOrder: orderIn(question) !== null };
        const all = action ? [action, ...also] : [];
        const now = all.filter((one) => isDoneByHerself(one, situation));
        const offers = all
          .filter((one) => !now.includes(one) && !isDrawn(one, surface))
          .map((one) => ({ action: one, where: whereItLeads(one, locale) }));
        // To an order of these words she answers "here we go", and she is not going yet
        const [first] = offers;
        const where = first && situation.isOrder ? first.where : null;
        const text = where === null ? step.answer.text : jen.offered(where);
        change(answerId, { text, citations, surface, next, offers });
        setAnswering(false);
        setMood('talking');
        setTimeout(() => {
          setMood('calm');
        }, talkingTime(text));
        void actInOrder(now, text);
        return { ...step.answer, text };
      }
    }
    return null;
  }

  /** Also in the middle of an answer, which then has nobody to listen to it. */
  function startOver() {
    leaving.current.abort();
    leaving.current = new AbortController();
    setAnswering(false);
    setMood('calm');
    setMessages([]);
  }

  return { messages, asked, mood, isAnswering, ask, act, startOver };
}
