/** What a search engine shows of a description before it cuts it, more or less. */
const room = 158;

/** The sentences of a text that fit whole. If not even the first one does, it is cut between two words. */
export function inShort(text = ''): string {
  if (text.length <= room) return text;
  const sentences = text.slice(0, room + 1).match(/^.*[.?!](?=\s)/s)?.[0];
  if (sentences !== undefined && sentences.length > room / 2) return sentences;
  return `${text.slice(0, room - 1).replace(/[\s,;:]+\S*$/, '')}…`;
}
