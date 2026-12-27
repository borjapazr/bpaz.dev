import { type Page, pageSchema, toInternalPath } from '@bpaz/contracts';
import { Link, type LinkProps, useLocation } from '@tanstack/react-router';
import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';

import { useLocale, useSiteText } from '../../shared/i18n/use-locale.ts';
import { wholeMap } from '../../shared/i18n/whole-map.ts';
import { BrushLink } from '../../shared/ui/BrushLink.tsx';
import { LineIcon, type LineIconName } from '../../shared/ui/LineIcon.tsx';
import { onPhone } from '../../shared/ui/on-phone.ts';
import { PenStroke } from '../../shared/ui/PenStroke.tsx';
import { AskField } from './AskField.tsx';
import { ConversationPanel } from './ConversationPanel.tsx';
import { Magpie } from './Magpie.tsx';
import { useConversation } from './use-conversation.ts';
import { useLeaving } from './use-leaving.ts';

import styles from './AssistantBar.module.css';

const asideTime = 4000;

/** Always at hand: the pages of the site and Jen, who can take you to any of them. */
export function AssistantBar() {
  const locale = useLocale();
  const { jen, navigation } = useSiteText();
  const page = usePage();
  const bar = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [aside, setAside] = useState<string | null>(null);
  const close = useCallback(() => {
    setOpen(false);
  }, []);
  const { messages, mood, ask, startOver } = useConversation((said) => {
    // On a phone the sheet covers what she has just done
    if (!onPhone()) return;
    close();
    setAside(said);
  });
  useLeaving(bar, open, close);

  useEffect(() => {
    if (aside === null) return;
    const timer = setTimeout(() => {
      setAside(null);
    }, asideTime);
    return () => {
      clearTimeout(timer);
    };
  }, [aside]);

  function askAndShow(question: string) {
    setOpen(true);
    void ask(question);
  }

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
          onAsk={askAndShow}
          onFocus={() => {
            setOpen(true);
          }}
        />
      </div>
      <ConversationPanel
        open={open}
        messages={messages}
        mood={mood}
        suggestions={jen.suggestions[page]}
        onAsk={askAndShow}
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
