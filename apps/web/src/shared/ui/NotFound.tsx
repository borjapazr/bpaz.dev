import { Link } from '@tanstack/react-router';

import { useLocale, useSiteText } from '../i18n/use-locale.ts';
import { Sheet } from './Sheet.tsx';

export function NotFound() {
  const locale = useLocale();
  const { notFound } = useSiteText();
  return (
    <Sheet>
      <h1>{notFound.title}</h1>
      <p className="lead">{notFound.text}</p>
      <p>
        <Link to="/$locale" params={{ locale }}>
          {notFound.back}
        </Link>
      </p>
    </Sheet>
  );
}
