import { useEffect, useState } from 'react';

/** Returns `value` after it has stopped changing for `delay` ms (search inputs, lookups — docs/10 §5.2: 250 ms). */
export function useDebouncedValue(value, delay = 250) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}
