export type Theme = 'light' | 'dark';

const key = 'theme';

/** The paper of each one, for the browser: a phone paints with it what is around the page. */
export const papers: Readonly<Record<Theme, string>> = { light: '#f1f5fb', dark: '#0e2b7c' };
/** The same ones behind a window that has opened over the page: `--veiled`, that a browser cannot read from there. */
export const veiledPapers: Readonly<Record<Theme, string>> = { light: '#909bbb', dark: '#0d2672' };
const around = 'meta[name=theme-color]';
let isVeiled = false;

/** Runs before the first paint, so a dark visitor never sees a white flash. */
export const themeScript = `(()=>{try{const t=localStorage.getItem('${key}')??(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');document.documentElement.dataset.theme=t;document.querySelectorAll('${around}').forEach((m)=>{m.content=t==='dark'?'${papers.dark}':'${papers.light}'})}catch{}})()`;

export function currentTheme(): Theme {
  return document.documentElement.dataset['theme'] === 'dark' ? 'dark' : 'light';
}

function paintAround(): void {
  const colour = (isVeiled ? veiledPapers : papers)[currentTheme()];
  for (const paper of document.querySelectorAll<HTMLMetaElement>(around)) paper.content = colour;
}

/** With a window open what is around the page goes dark with it. If not, the hour of a phone stays on a strip of paper. */
export function veilAround(isDark: boolean): void {
  isVeiled = isDark;
  paintAround();
}

export function setTheme(theme: Theme): void {
  document.documentElement.dataset['theme'] = theme;
  paintAround();
  try {
    localStorage.setItem(key, theme);
  } catch {
    // Private browsing may refuse to store it. The theme still changes for this visit
  }
}
