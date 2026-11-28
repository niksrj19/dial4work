'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../api/client';
import { ApiError } from '../api/errors';

/**
 * GET from the API in the browser (through the BFF). While a new page or filter loads, the
 * previous data stays on screen (marked `loading`) so lists don't flash empty.
 * Pass null to wait (e.g. until a filter is chosen).
 */
export function useApi<T>(path: string | null) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(path !== null);
  const [tick, setTick] = useState(0);
  const latest = useRef(0);

  useEffect(() => {
    if (path === null) return;
    const id = ++latest.current;
    setLoading(true);
    setError(null);
    api<T>(path)
      .then((d) => id === latest.current && setData(d))
      .catch((e) => id === latest.current && setError(e instanceof ApiError ? e.message : 'Could not load'))
      .finally(() => id === latest.current && setLoading(false));
  }, [path, tick]);

  /** Load the same path again (after an action changed the data). */
  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { data, error, loading, reload, setData };
}

/** Read and write a page's filters in the URL (?page=2&role=worker) without a server round trip. */
export function useUrlState() {
  const params = useSearchParams();
  const path = usePathname();
  const get = (key: string) => params.get(key) ?? undefined;
  const set = (changes: Record<string, string | number | undefined>) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(changes)) {
      if (v === undefined || v === '' || v === 0) next.delete(k);
      else next.set(k, String(v));
    }
    const qs = next.toString();
    // History API: Next keeps useSearchParams in sync, and nothing re-renders on the server.
    window.history.replaceState(null, '', qs ? `${path}?${qs}` : path);
  };
  return { get, set };
}
