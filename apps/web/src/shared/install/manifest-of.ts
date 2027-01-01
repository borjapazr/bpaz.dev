import { siteTexts } from '@bpaz/content';
import type { Locale } from '@bpaz/contracts';

/** What makes Jen come out as soon as the page is there. */
export const callsJen = '#jen';

const png = (name: string, size: number) => ({
  src: `/icons/${name}.png`,
  sizes: `${size}x${size}`,
  type: 'image/png',
});

/**
 * What a browser needs to install the site. It is the same one in the three languages, and that is what its `id` says: it
 * opens in the one in which it was installed.
 */
export function manifestOf(locale: Locale) {
  const { meta, navigation, jen } = siteTexts[locale];
  const screenshot = (screen: 'home' | 'world', isWide: boolean) => ({
    src: `/app/${locale}-${screen}${isWide ? '-wide' : ''}.webp`,
    sizes: isWide ? '1440x810' : '824x1760',
    type: 'image/webp',
    form_factor: isWide ? 'wide' : 'narrow',
    label: screen === 'home' ? navigation.home : navigation.worldShort,
  });
  const shortcut = (name: string, address: string, icon: string) => ({
    name,
    url: `/${locale}${address}`,
    icons: [png(`to-${icon}`, 96)],
  });
  return {
    id: '/',
    name: 'Borja Paz',
    short_name: 'Borja Paz',
    description: meta.description,
    lang: locale,
    start_url: `/${locale}`,
    scope: '/',
    display: 'standalone',
    background_color: '#f1f5fb',
    theme_color: '#15389b',
    icons: [png('192', 192), png('512', 512), { ...png('maskable', 512), purpose: 'maskable' }],
    shortcuts: [
      shortcut(navigation.worldShort, '/world', 'world'),
      shortcut(navigation.writing, '/writing', 'writing'),
      shortcut(jen.placeholder, callsJen, 'jen'),
    ],
    screenshots: [
      screenshot('home', false),
      screenshot('world', false),
      screenshot('home', true),
      screenshot('world', true),
    ],
  };
}
