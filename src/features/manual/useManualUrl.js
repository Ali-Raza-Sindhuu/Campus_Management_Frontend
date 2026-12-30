import { useSearchParams } from 'react-router-dom';

/** The page state of the manual lives in the URL. A change of `null` removes the key. */
export function useManualUrl() {
  const [params, setParams] = useSearchParams();
  const next = (changes) => {
    const copy = new URLSearchParams(params);
    for (const [key, value] of Object.entries(changes)) if (value === null || value === undefined) copy.delete(key); else copy.set(key, value);
    return copy;
  };
  return { params, href: (changes) => `?${next(changes)}`, go: (changes, options) => setParams(next(changes), options) };
}

export const flowsHref = (feature) => `/admin/manual/modules-flows?${new URLSearchParams({ module: feature.group, feature: feature.id })}`;
export const guideHref = (feature, part) => `/admin/manual/system-features-details?${new URLSearchParams({ feature: feature.id, ...(part && { part }) })}`;
export const calm = () => typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
