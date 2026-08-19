import { useEffect, useState } from 'react';

/** Delays reacting to a fast-changing value (e.g. search text) by `delayMs` -- Explore's search input uses this so it queries once typing pauses, not on every keystroke. */
export function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timeout = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timeout);
  }, [value, delayMs]);

  return debounced;
}
