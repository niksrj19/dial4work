'use client';

import { useCallback, useState } from 'react';
import { ApiError } from '../api/errors';

/**
 * Wraps an async action with loading + error state. Errors from the API already carry a
 * message in the user's language, so we can show them directly.
 */
export function useAction<A extends unknown[], R>(fn: (...args: A) => Promise<R>) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);

  const run = useCallback(
    async (...args: A): Promise<R | undefined> => {
      setPending(true);
      setError(null);
      setErrorCode(null);
      try {
        return await fn(...args);
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'Something went wrong');
        setErrorCode(err instanceof ApiError ? err.code : 'INTERNAL');
        return undefined;
      } finally {
        setPending(false);
      }
    },
    [fn],
  );

  return { run, pending, error, errorCode, setError };
}
