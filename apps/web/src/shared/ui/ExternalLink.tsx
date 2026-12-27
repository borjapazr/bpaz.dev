import type { ReactNode } from 'react';

import { useSiteText } from '../i18n/use-locale.ts';

export function ExternalLink({ href, children }: Readonly<{ href: string; children: ReactNode }>) {
  const { navigation } = useSiteText();
  return (
    <a href={href} target="_blank" rel="noopener">
      {children}
      <span className="visually-hidden"> ({navigation.newTab})</span>
    </a>
  );
}
