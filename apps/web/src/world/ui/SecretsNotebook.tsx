import { secretTexts } from '@bpaz/content';
import { type SecretId, secretIds } from '@bpaz/contracts';
import { useState } from 'react';

import { useLocale, useSiteText } from '../../shared/i18n/use-locale.ts';
import { Drawer } from './Drawer.tsx';
import { SecretDrawing } from './SecretDrawing.tsx';

import styles from './SecretsNotebook.module.css';

/**
 * A page with a place for each secret, as an album: the ones that have been found are stuck on it, and
 * where one is missing there is a riddle for who presses it.
 */
export function SecretsNotebook({ found }: Readonly<{ found: readonly SecretId[] }>) {
  const { secrets, some } = useSiteText().world;
  const texts = secretTexts[useLocale()];
  const [chosen, setChosen] = useState<SecretId | null>(null);
  if (found.length === 0) return null;
  // Until somebody chooses, the first one that they still have to find
  const shown = chosen ?? secretIds.find((id) => !found.includes(id)) ?? secretIds[0];
  const isFound = found.includes(shown);
  return (
    <Drawer title={secrets.title} count={some(found.length, secretIds.length)}>
      <ul className={styles['album']}>
        {secretIds.map((id, index) => (
          <li key={id}>
            <button
              type="button"
              data-found={found.includes(id)}
              aria-pressed={id === shown}
              aria-label={found.includes(id) ? texts[id].name : secrets.missing(index + 1)}
              onClick={() => {
                setChosen(id);
              }}
            >
              {found.includes(id) ? <SecretDrawing id={id} /> : <span>?</span>}
            </button>
          </li>
        ))}
      </ul>
      <p className={styles['about']} data-found={isFound} aria-live="polite">
        {isFound ? <strong>{texts[shown].name}</strong> : null}
        {texts[shown].riddle}
      </p>
    </Drawer>
  );
}
