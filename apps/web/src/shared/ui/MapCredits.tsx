import { useSiteText } from '../i18n/use-locale.ts';
import { ExternalLink } from './ExternalLink.tsx';

/** Who made the data that the map is drawn with. Both ask for it next to the map, and they are right. */
export function MapCredits({ className }: Readonly<{ className?: string | undefined }>) {
  const { footer } = useSiteText();
  return (
    <p className={className}>
      {footer.map}{' '}
      <ExternalLink href="https://www.openstreetmap.org/copyright">
        ©&nbsp;OpenStreetMap
      </ExternalLink>
      {' · '}
      <ExternalLink href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md">
        Terrain&nbsp;Tiles
      </ExternalLink>
    </p>
  );
}
