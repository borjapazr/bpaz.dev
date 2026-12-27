import { secretTexts } from '@bpaz/content';
import { type SecretId, secretIds } from '@bpaz/contracts';

import { useLocale, useSiteText } from '../../shared/i18n/use-locale.ts';
import { Drawer } from './Drawer.tsx';

import styles from './SecretsNotebook.module.css';

/** The ones that have been found, by their name. Of the rest there is only a riddle. */
export function SecretsNotebook({ found }: Readonly<{ found: readonly SecretId[] }>) {
  const { secrets, some } = useSiteText().world;
  const texts = secretTexts[useLocale()];
  if (found.length === 0) return null;
  return (
    <Drawer title={secrets.title} count={some(found.length, secretIds.length)}>
      <ul className={styles['riddles']}>
        {secretIds.map((id) => (
          <li key={id} data-found={found.includes(id)}>
            {found.includes(id) ? texts[id].name : texts[id].riddle}
          </li>
        ))}
      </ul>
    </Drawer>
  );
}
