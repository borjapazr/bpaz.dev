/** Drafts are visible while writing, never in what gets published. */
export const showDrafts: boolean =
  import.meta.env.DEV || import.meta.env['VITE_SHOW_DRAFTS'] === 'true';
