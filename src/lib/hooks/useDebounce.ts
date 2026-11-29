'use client';

import { useEffect, useState } from 'react';

/**
 * The value, but only after it has stopped changing for `delay` ms (default 300).
 * Typing "plumber" quickly gives one update, not seven — so one API call, not seven.
 *
 *   const term = useDebounce(input, 300);
 *   useQuery({ queryKey: ['x', term], queryFn: ({ signal }) => api(`/x?q=${term}`, { signal }) });
 *
 * Paired with React Query + an AbortSignal: when a newer term arrives while the older request is
 * still running, the older request is cancelled (AbortController) and only the newest is shown.
 */
export function useDebounce<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);
  return debounced;
}
