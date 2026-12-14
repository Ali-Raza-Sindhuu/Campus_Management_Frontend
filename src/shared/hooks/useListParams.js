import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';

/**
 * List state kept in the URL (docs/10 §5.4: `?page=2&status=active` links are shareable).
 * `defaults` lists every key the page uses; values equal to the default are left out of the URL.
 * Changing anything but `page` resets `page` to 1.
 */
export function useListParams(defaults) {
  const [searchParams, setSearchParams] = useSearchParams();
  const params = useMemo(() => {
    const result = { ...defaults };
    for (const key of Object.keys(defaults)) {
      const raw = searchParams.get(key);
      if (raw !== null) result[key] = typeof defaults[key] === 'number' ? Number(raw) || defaults[key] : raw;
    }
    return result;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const update = useCallback((changes) => {
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      const merged = { ...changes };
      if (!('page' in changes)) merged.page = defaults.page ?? 1;
      for (const [key, value] of Object.entries(merged)) {
        if (value === undefined || value === null || value === '' || value === defaults[key]) next.delete(key);
        else next.set(key, String(value));
      }
      return next;
    }, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [setSearchParams]);

  const activeFilters = Object.keys(defaults).filter((key) => !['page', 'pageSize', 'sort'].includes(key) && params[key] !== defaults[key]);
  return [params, update, activeFilters];
}
