import { placeTexts } from '@bpaz/content';
import { isPlaceStamp, type StampId, stampIds } from '@bpaz/contracts';
import { Link } from '@tanstack/react-router';

import { useLocale, useSiteText } from '../../shared/i18n/use-locale.ts';
import { secretsMemory, stampsMemory } from './memories.ts';
import { useMemory } from './memory.ts';
import { Stamp } from './Stamp.tsx';

import styles from './Credential.module.css';

/** The stamps of the places where the visitor has been, as on the Camino. No order and no hurry. */
export function Credential() {
  const locale = useLocale();
  const { credential } = useSiteText().world;
  const visited = useMemory(stampsMemory);
  const secrets = useMemory(secretsMemory);
  const has = (id: StampId) => (isPlaceStamp(id) ? visited.includes(id) : secrets.includes(id));
  return (
    <details className={styles['credential']}>
      <summary>{credential.title(stampIds.filter(has).length, stampIds.length)}</summary>
      <p>{credential.lead}</p>
      <ul>
        {stampIds.map((id) => (
          <li key={id}>
            {isPlaceStamp(id) ? (
              <Link
                to="/$locale/world/{-$place}"
                params={{ locale, place: id }}
                search={{}}
                resetScroll={false}
              >
                {has(id) ? (
                  <Stamp id={id} />
                ) : (
                  <span className={styles['empty']}>{placeTexts[locale][id].name}</span>
                )}
              </Link>
            ) : has(id) ? (
              <Stamp id={id} />
            ) : (
              <div className={styles['empty']}>
                <b aria-hidden="true">?</b>
                <span className="visually-hidden">{credential.hidden}</span>
              </div>
            )}
          </li>
        ))}
      </ul>
    </details>
  );
}
