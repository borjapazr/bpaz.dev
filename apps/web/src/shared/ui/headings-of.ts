/** What the list next to a page says of its chapters. */
export const headingsOf = <Id extends string>({
  ids,
  sections,
}: Readonly<{ ids: readonly Id[]; sections: Readonly<Record<Id, { readonly title: string }>> }>) =>
  ids.map((id) => ({ id, text: sections[id].title }));
