/** Where the person looks for workers, kept in a cookie (guests) and on the account (logged in). */
export const LOCATION_COOKIE = 'sm_city';

export interface SavedLocation {
  stateId: number;
  cityId: number;
}

/** "3.17" → { stateId: 3, cityId: 17 } */
export function parseLocation(raw: string | undefined | null): SavedLocation | null {
  const m = /^(\d+)\.(\d+)$/.exec(raw ?? '');
  return m ? { stateId: Number(m[1]), cityId: Number(m[2]) } : null;
}

export const formatLocation = (l: SavedLocation) => `${l.stateId}.${l.cityId}`;
