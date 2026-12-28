import { useLocale, useSiteText } from '../i18n/use-locale.ts';
import { Sheet } from './Sheet.tsx';

/**
 * Something that nobody expected has failed. Without this the visitor would be left with an empty page, and no way
 * out of it. Its way home is of the browser, and not of the application: that one may be what is broken.
 */
export function Mishap() {
  const locale = useLocale();
  const { mishap, notFound } = useSiteText();
  return (
    <main id="content">
      <Sheet>
        <h1>{mishap.title}</h1>
        <p className="lead">{mishap.text}</p>
        <p>
          <button
            type="button"
            onClick={() => {
              location.reload();
            }}
          >
            {mishap.again}
          </button>
        </p>
        <p>
          <a href={`/${locale}`}>{notFound.back}</a>
        </p>
      </Sheet>
    </main>
  );
}
