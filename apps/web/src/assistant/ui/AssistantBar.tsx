import { type Action, type Page, pageSchema, toInternalPath } from '@bpaz/contracts';
import { Link, type LinkProps, useLocation, useRouter } from '@tanstack/react-router';
import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';

import { useLocale, useSiteText } from '../../shared/i18n/use-locale.ts';
import { wholeMap } from '../../shared/i18n/whole-map.ts';
import { remarks } from '../../shared/stage/remarks.ts';
import { BrushLink } from '../../shared/ui/BrushLink.tsx';
import { LineIcon, type LineIconName } from '../../shared/ui/LineIcon.tsx';
import { onPhone } from '../../shared/ui/on-phone.ts';
import { PenStroke } from '../../shared/ui/PenStroke.tsx';
import { AskField } from './AskField.tsx';
import { ConversationPanel } from './ConversationPanel.tsx';
import { Magpie } from './Magpie.tsx';
import { useBrowserTools } from './use-browser-tools.ts';
import { useConversation } from './use-conversation.ts';
import { useLeaving } from './use-leaving.ts';

import styles from './AssistantBar.module.css';

/** Long enough to read it: a moment to notice it, and then its letters. */
const asideTime = (said: string) => 2500 + said.length * 45;

/** Always at hand: the pages of the site and Jen, who can take you to any of them. */
export function AssistantBar() {
  const locale = useLocale();
  const { jen, navigation } = useSiteText();
  const page = usePage();
  const router = useRouter();
  const bar = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [aside, setAside] = useState<string | null>(null);
  const close = useCallback(() => {
    setOpen(false);
  }, []);
  const stepAside = (action: Action, said: string | null) => {
    // On a phone the sheet covers what she has just done, and on the map she covers the place
    if (!onPhone() && !isOnTheMap(action)) return;
    close();
    setAside(said);
  };
  const { messages, mood, isAnswering, ask, act, startOver } = useConversation(stepAside);
  useLeaving(bar, open, close);

  useEffect(() => {
    if (aside === null) return;
    const timer = setTimeout(() => {
      setAside(null);
    }, asideTime(aside));
    return () => {
      clearTimeout(timer);
    };
  }, [aside]);

  useEffect(
    () =>
      remarks.subscribe((said) => {
        // In the middle of a conversation it would be an interruption
        if (!open) setAside(said);
      }),
    [open],
  );

  async function askAndShow(question: string) {
    setOpen(true);
    return ask(question);
  }

  const onAsk = (question: string) => void askAndShow(question);
  useBrowserTools({
    locale,
    act,
    ask: askAndShow,
    open: async (address) => router.navigate({ href: address }),
  });

  return (
    // In the world the card is on the right, so Jen moves to the other end of the bar
    <div
      ref={bar}
      className={styles['bar']}
      data-jen={page === 'world' ? 'start' : 'end'}
      data-open={open}
    >
      <div className={styles['field']}>
        <AskField
          isBusy={isAnswering}
          onAsk={onAsk}
          onFocus={() => {
            setOpen(true);
          }}
        />
      </div>
      <ConversationPanel
        open={open}
        messages={messages}
        mood={mood}
        isAnswering={isAnswering}
        suggestions={jen.suggestions[page]}
        onAsk={onAsk}
        onAct={(action) => void act(action)}
        onStartOver={startOver}
        onClose={close}
      />
      <nav className={styles['pages']} aria-label={navigation.label}>
        <PageLink icon="home" to="/$locale" params={{ locale }} activeOptions={{ exact: true }}>
          {navigation.home}
        </PageLink>
        <PageLink icon="buoy" to="/$locale/writing" params={{ locale }}>
          {navigation.writing}
        </PageLink>
        <button
          type="button"
          className={styles['jen']}
          aria-label={jen.name}
          aria-expanded={open}
          onClick={() => {
            setOpen(!open);
          }}
        >
          <Magpie mood={mood} />
          <span>Jen</span>
        </button>
        <PageLink icon="person" to="/$locale/about" params={{ locale }}>
          {navigation.about}
        </PageLink>
        <BrushLink size="small" to="/$locale/world/{-$place}" params={wholeMap(locale)}>
          <span className={styles['long']}>
            {page === 'world' ? navigation.worldShort : navigation.world}
          </span>
          <span className={styles['short']}>
            {navigation.worldShort}
            <PenStroke />
          </span>
        </BrushLink>
      </nav>
      <output className={styles['aside']} hidden={aside === null}>
        {aside}
      </output>
    </div>
  );
}

function isOnTheMap(action: Action): boolean {
  return (
    action.type === 'go-to-place' ||
    action.type === 'start-tour' ||
    (action.type === 'open-page' && action.page === 'world')
  );
}

function usePage(): Page {
  const { pathname } = useLocation();
  return pageSchema.catch('home').parse(toInternalPath(pathname).split('/')[2]);
}

interface PageLinkProps extends Pick<LinkProps, 'to' | 'params' | 'activeOptions'> {
  readonly icon: LineIconName;
  readonly children: ReactNode;
}

function PageLink({ icon, children, ...link }: PageLinkProps) {
  return (
    <Link {...link} className={styles['page']}>
      <LineIcon name={icon} />
      <span>
        {children}
        <PenStroke />
      </span>
    </Link>
  );
}
