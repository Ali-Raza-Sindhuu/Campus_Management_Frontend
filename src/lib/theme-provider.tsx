/**
 * Single, app-wide dark-mode mechanism for NorthBridge.
 *
 * This replaces (Phase 2 will finish wiring the removal of):
 *  - the unused global Tailwind `.dark` class that nothing toggled
 *  - the admin-only `darkMode` state + 'northbridge-admin-theme' key
 *    that lived inside AdminPortalShell.tsx
 *
 * It supports 'light' | 'dark' | 'system' for the current page session,
 * follows the OS preference live when 'system' is picked,
 * and applies a single `.dark` class + `data-theme` attribute on
 * <html> so every scope in index.css (admin, public site, student/
 * teacher portals, campus-erp) re-themes together.
 *
 * Pair this with the no-flash boot script documented in
 * PHASE_1_REPORT.md (added to index.html) so the correct theme is set
 * before React mounts.
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

export type ThemePreference = 'light' | 'dark' | 'system';
type ResolvedTheme = 'light' | 'dark';

interface ThemeContextValue {
  /** What the user picked: 'light' | 'dark' | 'system'. */
  preference: ThemePreference;
  /** What is actually applied right now ('system' resolves to 'light' or 'dark'). */
  resolvedTheme: ResolvedTheme;
  setPreference: (preference: ThemePreference) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function getSystemTheme(): ResolvedTheme {
  if (typeof window === 'undefined' || !window.matchMedia) return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function applyThemeToDocument(resolved: ResolvedTheme) {
  const root = document.documentElement;
  root.classList.toggle('dark', resolved === 'dark');
  root.setAttribute('data-theme', resolved);
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [preference, setPreferenceState] = useState<ThemePreference>('system');
  const [systemTheme, setSystemTheme] = useState<ResolvedTheme>(() => getSystemTheme());

  const resolvedTheme: ResolvedTheme = preference === 'system' ? systemTheme : preference;

  useEffect(() => {
    applyThemeToDocument(resolvedTheme);
  }, [resolvedTheme]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (event: MediaQueryListEvent) => {
      setSystemTheme(event.matches ? 'dark' : 'light');
    };
    media.addEventListener('change', handleChange);
    return () => media.removeEventListener('change', handleChange);
  }, []);

  const setPreference = useCallback((next: ThemePreference) => setPreferenceState(next), []);

  const value = useMemo<ThemeContextValue>(
    () => ({ preference, resolvedTheme, setPreference }),
    [preference, resolvedTheme, setPreference],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}
