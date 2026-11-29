import 'server-only';
import { serverApi } from '@/lib/api/server';
import type { Agreement, Category, Place, TopSkill } from '../types';

/**
 * Public, rarely-changing data → cached on the Next.js server and shared by all users.
 * Admin changes appear within the revalidate window (or instantly via revalidateTag).
 */
export const CACHE_TAGS = { catalog: 'catalog', locations: 'locations', agreements: 'agreements' } as const;

/**
 * Cached list that never treats "empty" as final: if the cached copy is empty (e.g. the page
 * was opened before the database was seeded), ask the API again without the cache.
 * Without this, an empty list would stick for the whole revalidate window.
 */
async function cachedList<T>(path: string, revalidate: number, tag: string, isUsable: (rows: T[]) => boolean = (r) => r.length > 0): Promise<T[]> {
  const cached = await serverApi<T[]>(path, { auth: false, cache: { revalidate, tags: [tag] } });
  if (Array.isArray(cached) && isUsable(cached)) return cached;
  return serverApi<T[]>(path, { auth: false, cache: 'no-store' });
}

/** Categories are only useful with skills inside them (home tiles and worker onboarding list skills). */
export const hasSkills = (cats: Category[]) => cats.some((c) => (c.skills?.length ?? 0) > 0);

export const getCategories = () => cachedList<Category>('/categories', 3600, CACHE_TAGS.catalog, hasSkills);

/** Home page: the 10 most wanted kinds of work in a city. Same for everyone there: cached 24 h. */
export const getTopSkills = (cityId?: number) =>
  cachedList<TopSkill>(cityId ? `/categories/top?cityId=${cityId}` : '/categories/top', 86_400, CACHE_TAGS.catalog);

export const getStates = () => cachedList<Place>('/locations/states', 86_400, CACHE_TAGS.locations);

export const getCities = (stateId: number) => cachedList<Place>(`/locations/states/${stateId}/cities`, 86_400, CACHE_TAGS.locations);

export const getAreas = (cityId: number) => cachedList<Place>(`/locations/cities/${cityId}/areas`, 86_400, CACHE_TAGS.locations);

export const getCurrentAgreement = (lang: 'hi' | 'en') =>
  serverApi<Agreement>(`/agreements/current?type=worker_partner&lang=${lang}`, {
    auth: false,
    cache: { revalidate: 600, tags: [CACHE_TAGS.agreements] },
  });
