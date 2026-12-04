'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useCallback } from 'react';
import { api } from '../api/client';

/**
 * Personal data lives under ['mine', userId, …]: a different person logging in on the same
 * device never sees the previous person's cached data, and one call refreshes all of it.
 */
export const mineKey = (userId: string, ...parts: (string | number)[]) => ['mine', userId, ...parts] as const;

/** GET a personal API path through the cache. */
export function useMine<T>(userId: string, path: string, opts: { enabled?: boolean; staleTime?: number } = {}) {
  return useQuery({
    queryKey: mineKey(userId, path),
    queryFn: ({ signal }) => api<T>(path, { signal }),
    enabled: opts.enabled ?? true,
    ...(opts.staleTime !== undefined && { staleTime: opts.staleTime, gcTime: Math.max(opts.staleTime, 30 * 60_000) }),
  });
}

/** Lists that change as customers call (leads, contacts, worker home): kept 5 minutes, refreshed by any change the person makes. */
export const LIST_CACHE_MS = 5 * 60_000;

/** GET a public API path (states, categories) through the cache. */
export function usePublic<T>(path: string, opts: { enabled?: boolean; staleTime?: number } = {}) {
  const staleTime = opts.staleTime ?? 60 * 60_000;
  return useQuery({
    queryKey: ['public', path],
    queryFn: ({ signal }) => api<T>(path, { signal }),
    enabled: opts.enabled ?? true,
    staleTime,
    gcTime: Math.max(staleTime, 30 * 60_000),
  });
}

/** After the person changes something: refetch their cached data and the server-rendered frame. */
export function useRefreshMine() {
  const client = useQueryClient();
  const router = useRouter();
  return useCallback(() => {
    // A refetch already running (e.g. started by the save itself) is reused, not repeated.
    void client.invalidateQueries({ queryKey: ['mine'] }, { cancelRefetch: false });
    router.refresh();
  }, [client, router]);
}
