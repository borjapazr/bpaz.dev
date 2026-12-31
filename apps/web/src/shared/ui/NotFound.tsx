import { Link } from '@tanstack/react-router';

import { signed } from '../i18n/page-head.ts';
import { useLocale, useSiteText } from '../i18n/use-locale.ts';
import { Sheet } from './Sheet.tsx';

export function NotFound() {
  const locale = useLocale();
  const { notFound } = useSiteText();
  return (
    <Sheet>
      {/* No route answers for this page, so it carries its own */}
      <title>{signed(notFound.title)}</title>
      <meta name="robots" content="noindex" />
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
