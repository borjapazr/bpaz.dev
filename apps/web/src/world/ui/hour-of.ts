import type { Theme } from '../../shared/theme/theme.ts';

/** The middle of the day and of the night: what each theme of the page asks for. */
export const hourOf = (theme: Theme) => (theme === 'dark' ? 23 : 13);
