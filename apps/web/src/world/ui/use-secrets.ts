import { secretTexts } from '@bpaz/content';
import { type SecretId, secretIds } from '@bpaz/contracts';
import { useCallback, useEffect, useState } from 'react';

import { useLocale, useSiteText } from '../../shared/i18n/use-locale.ts';
import { remarks } from '../../shared/stage/remarks.ts';
import { createTelling } from '../domain/telling.ts';
import { secretsMemory } from './memories.ts';
import { useMemory } from './memory.ts';

/** How long somebody has to be looking at a secret for it to be theirs, in milliseconds. */
const timeToSee = 5000;

/** The secrets that this visitor knows, and what happens when they find one: Jen has something to say. */
export function useSecrets() {
  const locale = useLocale();
  const { secrets } = useSiteText().world;
  const found = useMemory(secretsMemory);

  const [isWorthSaying] = useState(createTelling);

  /** Says whether it is the first time that they find it. */
  const tell = useCallback(
    (id: SecretId, saying: number): boolean => {
      const isNew = secretsMemory.add(id);
      if (!isWorthSaying(id, saying) && !isNew) return false;
      const { says } = secretTexts[locale][id];
      const said = says[saying % says.length] ?? says[0];
      const count = secretsMemory.read().length;
      remarks.make(isNew ? `${said} ${secrets.found(count, secretIds.length)}` : said);
      return isNew;
    },
    [isWorthSaying, locale, secrets],
  );
  return { found, tell };
}

/**
 * Who is taken there from the parchment and stays to look has found it too. It is written down when they go: if they
 * press it before, Jen has something to say.
 */
export function useLookingAt(secret: SecretId | null): void {
  useEffect(() => {
    if (!secret) return;
    const since = performance.now();
    return () => {
      if (performance.now() - since > timeToSee) secretsMemory.add(secret);
    };
  }, [secret]);
}
