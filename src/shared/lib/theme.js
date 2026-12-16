import { useCallback, useEffect, useState } from 'react';

/*
 * Light / dark theme (docs/10 §2.8). The choice is remembered per browser; with no choice stored
 * the portal follows the operating system. Dark mode only re-points the tokens in `tokens.css`
 * (`.dark`), so components and pages never carry their own dark colours.
 */
const THEME_KEY = 'nbu.theme';

const prefersDark = () => window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;

export function readTheme() {
  const stored = localStorage.getItem(THEME_KEY);
  if (stored === 'light' || stored === 'dark') return stored;
  return prefersDark() ? 'dark' : 'light';
}

export function applyTheme(theme) {
  document.documentElement.classList.toggle('dark', theme === 'dark');
}

export function useTheme() {
  const [theme, setTheme] = useState(readTheme);

  useEffect(() => {
    applyTheme(theme);
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  const toggle = useCallback(() => setTheme((current) => (current === 'dark' ? 'light' : 'dark')), []);
  return { theme, setTheme, toggle };
}
