'use client';

import { api } from '@/lib/api/client';
import { formatLocation, LOCATION_COOKIE, SavedLocation } from './saved';

/** Remember the city on this device (1 year) and, when logged in, on the account. */
export async function saveLocation(loc: SavedLocation, loggedIn: boolean) {
  document.cookie = `${LOCATION_COOKIE}=${formatLocation(loc)}; path=/; max-age=${365 * 86_400}; samesite=lax`;
  if (loggedIn) await api('/me', { method: 'PATCH', body: { cityId: loc.cityId } });
}
