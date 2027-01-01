import type { Action } from '@bpaz/contracts';
import { Link, useRouter } from '@tanstack/react-router';
import { type ReactNode, useCallback, useEffect, useEffectEvent, useRef, useState } from 'react';

import { useLocale, useSiteText } from '../../shared/i18n/use-locale.ts';
import { callsJen } from '../../shared/install/manifest-of.ts';
import { again } from '../../shared/stage/again.ts';
import { remarks } from '../../shared/stage/remarks.ts';
import {
  isInTheWorld,
  isWorldAddress,
  otherSideOf,
  type Section,
  sectionFrom,
  sectionOf,
} from '../../shared/stage/two-sides.ts';
import { useHere, useLastPage, type Way, wayTo } from '../../shared/stage/use-here.ts';
import { BrushLink } from '../../shared/ui/BrushLink.tsx';
import { LineIcon, type LineIconName } from '../../shared/ui/LineIcon.tsx';
import { onPhone } from '../../shared/ui/on-phone.ts';
import { PenStroke } from '../../shared/ui/PenStroke.tsx';
import { bringNotes } from '../bring-notes.ts';
import { AskField } from './AskField.tsx';
import { ConversationPanel } from './ConversationPanel.tsx';
import { Magpie } from './Magpie.tsx';
import { useBrowserTools } from './use-browser-tools.ts';
import { useConversation } from './use-conversation.ts';
import { useFlight } from './use-flight.ts';
import { useLeaving } from './use-leaving.ts';
import { useSuggestions } from './use-suggestions.ts';

import styles from './AssistantBar.module.css';

/** Long enough to read it: a moment to notice it, and then its letters. */
const asideTime = (said: string) => 2500 + said.length * 45;

/** Always at hand: the pages of the site and Jen, who can take you to any of them. */
export function AssistantBar() {
  const locale = useLocale();
  const { jen, navigation } = useSiteText();
  const here = useHere();
  const lastPage = useLastPage(here);
  const isWorld = isInTheWorld(here);
  const section = sectionOf(here);
  const router = useRouter();
  const bar = useRef<HTMLDivElement>(null);
  const bird = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [aside, setAside] = useState<string | null>(null);
  const takesOff = useFlight(bird, `${isWorld ? 'world' : 'website'} ${open ? 'window' : 'bar'}`);
  const close = useCallback(() => {
    takesOff();
    setOpen(false);
  }, [takesOff]);
  const stepAside = (action: Action, said: string | null) => {
    // On a phone the sheet covers what she has just done, and on the map she covers the place
    if (!onPhone() && !isOnTheMap(action)) return;
    close();
    setAside(said);
  };
  const { messages, asked, mood, isAnswering, ask, act, startOver } = useConversation(stepAside);
  const { suggestions, renew } = useSuggestions(here.page, asked);
  function comeOut() {
    if (open) return;
    takesOff();
    renew();
    setOpen(true);
    // What she says there is also in the conversation, and the note would be over it
    setAside(null);
  }
  useLeaving(bar, open, close);

  // Whoever holds the icon of the site down can go straight to her. It is said once: coming back is not calling her again
  const answerTheCall = useEffectEvent(comeOut);
  useEffect(() => {
    const call = requestAnimationFrame(() => {
      if (location.hash !== callsJen) return;
      history.replaceState(history.state, '', location.pathname + location.search);
      answerTheCall();
    });
    return () => {
      cancelAnimationFrame(call);
    };
  }, []);

  useEffect(() => {
    if (open || isWorld) void bringNotes().catch(() => null);
  }, [open, isWorld]);

  // From one side to the other the screen is for the change, and her window would be in front of it
  const closeForTheChange = useEffectEvent(close);
  useEffect(
    () =>
      router.subscribe('onBeforeNavigate', ({ fromLocation, toLocation }) => {
        if (!fromLocation || isWorldAddress(fromLocation) === isWorldAddress(toLocation)) return;
        closeForTheChange();
      }),
    [router],
  );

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
    comeOut();
    return ask(question);
  }

  const onAsk = (question: string) => void askAndShow(question);
  useBrowserTools({
    locale,
    act,
    ask: askAndShow,
    open: async (address) => router.navigate({ href: address }),
  });

  const linkTo = (to: Section) => ({
    way: wayTo(sectionFrom(here, to), locale),
    isCurrent: section === to,
  });
  return (
    // In the world the card is on the right, so Jen moves to the other end of the bar
    <div ref={bar} className={styles['bar']} data-jen={isWorld ? 'start' : 'end'} data-open={open}>
      <div className={styles['field']}>
        <AskField isBusy={isAnswering} onAsk={onAsk} onFocus={comeOut} />
      </div>
      <ConversationPanel
        open={open}
        messages={messages}
        mood={mood}
        isAnswering={isAnswering}
        suggestions={suggestions}
        onAsk={onAsk}
        onAct={(action) => void act(action)}
        onStartOver={() => {
          startOver();
          renew();
        }}
        onClose={close}
      />
      <nav className={styles['pages']} aria-label={navigation.label}>
        <PageLink icon="home" {...linkTo('home')}>
          {navigation.home}
        </PageLink>
        <PageLink icon="buoy" {...linkTo('writing')}>
          {navigation.writing}
        </PageLink>
        <button
          ref={bird}
          type="button"
          className={styles['jen']}
          aria-label={jen.name}
          aria-expanded={open}
          onClick={open ? close : comeOut}
        >
          <Magpie mood={mood} hasEdge />
          <span>Jen</span>
        </button>
        <PageLink icon="person" {...linkTo('about')}>
          {navigation.about}
        </PageLink>
        <BrushLink
          size="small"
          way={isWorld ? 'out' : 'in'}
          {...wayTo(otherSideOf(here, lastPage), locale)}
        >
          <BothSides of={[navigation.world, navigation.back]} shows={isWorld ? 1 : 0} kind="long" />
          <BothSides
            of={[navigation.worldShort, navigation.backShort]}
            shows={isWorld ? 1 : 0}
            kind="short"
          />
        </BrushLink>
      </nav>
      <output className={styles['aside']} hidden={aside === null}>
        {aside}
      </output>
    </div>
  );
}

const onTheMap = new Set<Action['type']>([
  'go-to-place',
  'start-tour',
  'follow-tour',
  'set-sky',
  'show-festival',
  'show-secret',
  'show-buoys',
  'move-map',
  'celebrate',
]);
const isOnTheMap = (action: Action): boolean =>
  onTheMap.has(action.type) || (action.type === 'open-page' && action.page === 'world');

interface BothSidesProps {
  readonly of: readonly [inTheWebsite: string, inTheWorld: string];
  readonly shows: 0 | 1;
  readonly kind: 'long' | 'short';
}

/** One button for both ways. It is as wide as the longest of its two names, so the bar never moves. */
function BothSides({ of, shows, kind }: BothSidesProps) {
  return (
    <span className={styles[kind]}>
      {of.map((name, index) => (
        <span key={name} hidden={index !== shows}>
          {name}
        </span>
      ))}
    </span>
  );
}

interface PageLinkProps {
  readonly icon: LineIconName;
  readonly way: Way;
  readonly isCurrent: boolean;
  readonly children: ReactNode;
}

function PageLink({ icon, way, isCurrent, children }: PageLinkProps) {
  return (
    <Link
      {...way}
      className={styles['page']}
      // The router knows of addresses, and what is current here is a section
      activeOptions={{ exact: true, includeSearch: true }}
      aria-current={isCurrent ? 'page' : undefined}
      onClick={() => {
        if (isCurrent) again.ask();
      }}
      resetScroll={!isCurrent}
    >
      <LineIcon name={icon} />
      <span>
        {children}
        <PenStroke />
      </span>
    </Link>
  );
}
