import type { Action, Citation } from '@bpaz/contracts';
import { useRouter } from '@tanstack/react-router';
import { useState } from 'react';

import { useLocale } from '../../shared/i18n/use-locale.ts';
import { setTheme } from '../../shared/theme/theme.ts';
import { addressOfAction } from '../address-of-action.ts';
import { askJen } from '../ask-jen.ts';
import type { Mood } from './Magpie.tsx';

export interface Message {
  readonly id: number;
  readonly from: 'visitor' | 'jen';
  readonly text: string;
  readonly citations: readonly Citation[];
}

const talkingTime = 1200;

/** What has been said, and what Jen does about it. `onAction` gets what she says when she acts. */
export function useConversation(onAction: (said: string) => void) {
  const locale = useLocale();
  const router = useRouter();
  const [messages, setMessages] = useState<readonly Message[]>([]);
  const [mood, setMood] = useState<Mood>('calm');

  function say(message: Omit<Message, 'id'>) {
    setMessages((before) => [...before, { ...message, id: before.length }]);
  }

  function act(action: Action) {
    if (action.type === 'set-theme') setTheme(action.theme);
    const href = addressOfAction(action, locale, router.state.location.pathname);
    if (href !== null) void router.navigate({ href });
  }

  async function ask(question: string): Promise<void> {
    if (mood === 'thinking') return;
    setMood('thinking');
    say({ from: 'visitor', text: question, citations: [] });
    const { text, citations, action } = await askJen({
      question,
      locale,
      path: router.state.location.pathname,
    });
    say({ from: 'jen', text, citations });
    setMood('talking');
    setTimeout(() => {
      setMood('calm');
    }, talkingTime);
    if (!action) return;
    act(action);
    onAction(text);
  }

  const startOver = () => {
    setMessages([]);
  };

  return { messages, mood, ask, startOver };
}
