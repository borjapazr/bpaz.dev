import { circled, type CircledPage } from '@bpaz/content';

import { useLocale } from '../i18n/use-locale.ts';

/** A text of a page, with a pen round the words that this page wants noticed. */
export function Circled({ of, children: text }: Readonly<{ of: CircledPage; children: string }>) {
  const words = circled[useLocale()][of].find((one) => text.includes(one));
  if (words === undefined) return text;
  const at = text.indexOf(words);
  // Whoever goes round a word with a pen takes the comma too. Outside, it would be left alone after the circle
  const ends = at + words.length + Number(/^[.,;:]/.test(text.slice(at + words.length)));
  return (
    <>
      {text.slice(0, at)}
      <span className="circle">{text.slice(at, ends)}</span>
      {text.slice(ends)}
    </>
  );
}
