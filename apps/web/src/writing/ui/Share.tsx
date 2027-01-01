import { useEffect, useState } from 'react';

import { useSiteText } from '../../shared/i18n/use-locale.ts';
import { inHand } from '../../shared/ui/on-phone.ts';

import styles from './Share.module.css';

/** The address that is for everybody, and not the one of whoever is looking at it: with no question and no part. */
const addressOfThis = (): string =>
  document.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.href ??
  location.origin + location.pathname;

/** True when the phone has taken care of it, also if they have changed their mind. */
async function shareWithThePhone(title: string, url: string): Promise<boolean> {
  if (!inHand() || !('share' in navigator)) return false;
  try {
    await navigator.share({ title, url });
    return true;
  } catch (error) {
    return error instanceof DOMException && error.name === 'AbortError';
  }
}

/**
 * Installed, the site has no bar with its address. In a hand it opens what the phone has for sending things, and anywhere
 * else it copies the address, which is what one does there.
 */
export function Share({ title }: Readonly<{ title: string }>) {
  const { writing } = useSiteText();
  const [isCopied, setIsCopied] = useState(false);

  useEffect(() => {
    if (!isCopied) return;
    const timer = setTimeout(() => {
      setIsCopied(false);
    }, 2000);
    return () => {
      clearTimeout(timer);
    };
  }, [isCopied]);

  async function share() {
    const url = addressOfThis();
    if (await shareWithThePhone(title, url)) return;
    await navigator.clipboard.writeText(url);
    setIsCopied(true);
  }

  return (
    <>
      <button
        type="button"
        className={styles['share']}
        data-copied={isCopied}
        onClick={() => void share().catch(() => {})}
      >
        <span>{writing.share}</span>
        <span aria-hidden="true">{writing.copied}</span>
      </button>
      <output className="visually-hidden">{isCopied ? writing.copied : ''}</output>
    </>
  );
}
