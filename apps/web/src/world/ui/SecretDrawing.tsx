import type { SecretId } from '@bpaz/contracts';

/** An engraving of what the map hides, as in the maps of when there was treasure. */
export function SecretDrawing({ id }: Readonly<{ id: SecretId }>) {
  return (
    <svg
      viewBox="0 0 76 66"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <use href={`/secrets.svg#${id}`} width="76" height="66" />
    </svg>
  );
}
