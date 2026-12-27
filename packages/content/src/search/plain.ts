const accents = /\p{Diacritic}/gu;
const separators = /[^\p{Letter}\p{Number}]+/gu;

/** Lower case, with no accents and no punctuation: "¿Llévame a Vigo?" is "llevame a vigo". */
export function plain(text: string): string {
  return text
    .normalize('NFD')
    .replaceAll(accents, '')
    .toLowerCase()
    .replaceAll(separators, ' ')
    .trim();
}
