/**
 * The title of a part of a page. What it says is in a box of its own, that knows where its last line ends: the stroke of
 * the pen, in `Sheet.module.css`, is as long as that. The titles of the articles come like this from `compile-article.ts`.
 */
export function PartTitle({ id, children }: Readonly<{ id: string; children: string }>) {
  return (
    <h2 id={id}>
      <span>{children}</span>
    </h2>
  );
}
