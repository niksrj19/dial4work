import 'server-only';
import { serverApi } from '@/lib/api/server';
import type { PublicWorker, ReviewList, SearchResult } from '../types';

/** Search results change constantly (availability, ratings) → never cached. */
export function searchWorkers(params: Record<string, string | number | undefined>) {
  const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== '').map(([k, v]) => [k, String(v)]));
  return serverApi<SearchResult>(`/search/workers?${qs}`, { cache: 'no-store' });
}

/** Public profile and reviews: short cache (60s) — fresh enough, and absorbs traffic spikes. */
export const getPublicWorker = (id: string) =>
  serverApi<PublicWorker>(`/workers/${id}`, { auth: false, cache: { revalidate: 60, tags: [`worker:${id}`] } });

export const getWorkerReviews = (id: string) =>
  serverApi<ReviewList>(`/workers/${id}/reviews?limit=20`, { auth: false, cache: { revalidate: 60, tags: [`worker:${id}`] } });
