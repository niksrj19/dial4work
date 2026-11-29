import 'server-only';
import { cookies } from 'next/headers';
import { cache } from 'react';
import { getSession, serverApi } from '@/lib/api/server';
import type { Me } from '../types';
import { LOCATION_COOKIE, parseLocation, SavedLocation } from './saved';

/**
 * The person's search city: the cookie first (no API call), otherwise — for a logged-in person
 * on a new device — the city saved on their account. Memoised per request (several page
 * sections ask for it).
 */
export const getSavedLocation = cache(async (): Promise<SavedLocation | null> => {
  const fromCookie = parseLocation((await cookies()).get(LOCATION_COOKIE)?.value);
  if (fromCookie) return fromCookie;
  if (!(await getSession())) return null;
  const me = await serverApi<Me>('/me', { cache: 'no-store' }).catch(() => null);
  return me?.cityId && me.stateId ? { stateId: me.stateId, cityId: me.cityId } : null;
});
