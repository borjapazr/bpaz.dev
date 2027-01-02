import bodyLetters from '@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-wght-normal.woff2?url';
import titleLetters from '@fontsource-variable/piazzolla/files/piazzolla-latin-wght-normal.woff2?url';
import { createRootRoute, HeadContent, Outlet, ScriptOnce, Scripts } from '@tanstack/react-router';
import type { ReactNode } from 'react';

import { sharedPicture } from '../shared/i18n/shared-picture.ts';
import { useLocale } from '../shared/i18n/use-locale.ts';
import { wholeScreen } from '../shared/stage/beside-the-notch.ts';
import { keepEarlyPresses } from '../shared/stage/early-press.ts';
import { papers, themeScript } from '../shared/theme/theme.ts';

import globalStyles from '../shared/styles/global.css?url';

/** The two that every page needs, asked for before the styles say so. */
const letters = (href: string) =>
  ({ rel: 'preload', as: 'font', type: 'font/woff2', href, crossOrigin: 'anonymous' }) as const;

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: wholeScreen },
      { name: 'theme-color', content: papers.light, media: '(prefers-color-scheme: light)' },
      { name: 'theme-color', content: papers.dark, media: '(prefers-color-scheme: dark)' },
      { property: 'og:type', content: 'website' },
      { property: 'og:image', content: sharedPicture() },
      { name: 'twitter:card', content: 'summary_large_image' },
    ],
    links: [
      letters(bodyLetters),
      letters(titleLetters),
      { rel: 'stylesheet', href: globalStyles },
      { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' },
      { rel: 'icon', href: '/icons/96.png', type: 'image/png', sizes: '96x96' },
      { rel: 'apple-touch-icon', href: '/icons/180.png', sizes: '180x180' },
      { rel: 'author', href: '/humans.txt', type: 'text/plain' },
    ],
  }),
  component: () => (
    <Document>
      <Outlet />
    </Document>
  ),
});

function Document({ children }: Readonly<{ children: ReactNode }>) {
  const locale = useLocale();
  return (
    <html lang={locale} suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body>
        <ScriptOnce>{`${themeScript};${keepEarlyPresses}`}</ScriptOnce>
        {children}
        <Scripts />
      </body>
    </html>
  );
}
