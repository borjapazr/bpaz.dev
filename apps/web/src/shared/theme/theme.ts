export type Theme = 'light' | 'dark';

const key = 'theme';

/** The paper of each one, for the browser: a phone paints with it what is around the page. */
export const papers: Readonly<Record<Theme, string>> = { light: '#f1f5fb', dark: '#0e2b7c' };
const around = 'meta[name=theme-color]';

/** Runs before the first paint, so a dark visitor never sees a white flash. */
export const themeScript = `(()=>{try{const t=localStorage.getItem('${key}')??(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');document.documentElement.dataset.theme=t;document.querySelectorAll('${around}').forEach((m)=>{m.content=t==='dark'?'${papers.dark}':'${papers.light}'})}catch{}})()`;

export function currentTheme(): Theme {
  return document.documentElement.dataset['theme'] === 'dark' ? 'dark' : 'light';
}

export function setTheme(theme: Theme): void {
  document.documentElement.dataset['theme'] = theme;
  for (const paper of document.querySelectorAll<HTMLMetaElement>(around))
    paper.content = papers[theme];
  try {
    localStorage.setItem(key, theme);
  } catch {
    // Private browsing may refuse to store it. The theme still changes for this visit
  }
}
