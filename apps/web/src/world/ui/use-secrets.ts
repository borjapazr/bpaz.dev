import { secretTexts } from '@bpaz/content';
import { type SecretId, secretIds } from '@bpaz/contracts';
import { useCallback, useSyncExternalStore } from 'react';

import { useLocale, useSiteText } from '../../shared/i18n/use-locale.ts';
import { remarks } from '../../shared/stage/remarks.ts';
import { secretsMemory } from './secrets-memory.ts';

const none: readonly SecretId[] = [];
const subscribe = (listener: () => void) => secretsMemory.subscribe(listener);

/** The secrets that this visitor knows, and what happens when they find one: Jen has something to say. */
export function useSecrets() {
  const locale = useLocale();
  const { secrets } = useSiteText().world;
  const found = useSyncExternalStore(
    subscribe,
    () => secretsMemory.read(),
    () => none,
  );

  const tell = useCallback(
    (id: SecretId, saying: number) => {
      const { says } = secretTexts[locale][id];
      const said = says[saying % says.length] ?? says[0];
      const isNew = secretsMemory.add(id);
      const count = secretsMemory.read().length;
      remarks.make(isNew ? `${said} ${secrets.found(count, secretIds.length)}` : said);
    },
    [locale, secrets],
  );
  return { found, tell };
}
