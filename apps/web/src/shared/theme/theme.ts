export type Theme = 'light' | 'dark';

const key = 'theme';

/** Runs before the first paint, so a dark visitor never sees a white flash. */
export const themeScript = `(()=>{try{const t=localStorage.getItem('${key}')??(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');document.documentElement.dataset.theme=t}catch{}})()`;

export function currentTheme(): Theme {
  return document.documentElement.dataset['theme'] === 'dark' ? 'dark' : 'light';
}

export function setTheme(theme: Theme): void {
  document.documentElement.dataset['theme'] = theme;
  try {
    localStorage.setItem(key, theme);
  } catch {
    // Private browsing may refuse to store it. The theme still changes for this visit
  }
}
