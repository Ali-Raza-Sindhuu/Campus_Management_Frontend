/** Reads a design token (CSS custom property from styles/tokens.css) for libraries that need literal colours, e.g. charts. */
export function token(name, fallback = '#000') {
  if (typeof window === 'undefined') return fallback;
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
}

/** Categorical chart palette — docs/10 §5.3 (brand, teal, indigo, gold, emerald, sky, violet, orange). */
export const chartPalette = () => ['--color-brand-600', '--color-teal-600', '--color-indigo-600', '--color-gold-500', '--color-emerald-600', '--color-sky-600', '--color-violet-600', '--color-orange-600'].map((name) => token(name));

/** Vivid palette for dashboard-type pages — docs/10 §2.7. */
export const vividPalette = () => ['--color-indigo-500', '--color-cyan-500', '--color-rose-500', '--color-amber-400', '--color-emerald-400', '--color-violet-500', '--color-orange-400', '--color-sky-400', '--color-fuchsia-500'].map((name) => token(name));
