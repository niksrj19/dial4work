'use client';

import { SESSION_ENDED_HEADER } from '../auth/cookies';
import { ApiError } from './errors';

/** Browser events the data cache (lib/query/QueryProvider) listens to. */
export const DATA_CHANGED = 'sm:data-changed';
export const AUTH_CHANGED = 'sm:auth-changed';

/**
 * For Client Components. Calls our own BFF (/api/bff/...), which adds the token from the
 * httpOnly cookie, refreshes it when needed, and forwards to the API. The browser never
 * sees a token.
 */
export async function api<T>(path: string, opts: { method?: string; body?: unknown; signal?: AbortSignal } = {}): Promise<T> {
  const res = await fetch(`/api/bff${path}`, {
    // Cancelled (AbortController) when a newer request replaces this one — e.g. the next keystroke.
    signal: opts.signal,
    method: opts.method ?? 'GET',
    headers: opts.body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    credentials: 'same-origin',
    cache: 'no-store',
  });
  if (res.headers.get(SESSION_ENDED_HEADER)) signedOut();
  if (!res.ok) throw await ApiError.from(res);
  // Anything saved → cached personal data (Account, Profile) is refreshed on next view.
  // (Analytics events are not changes.)
  if ((opts.method ?? 'GET') !== 'GET' && !path.startsWith('/events') && typeof window !== 'undefined') window.dispatchEvent(new Event(DATA_CHANGED));
  return (res.status === 204 ? undefined : await res.json()) as T;
}

/**
 * The login has ended (an admin suspended, deleted or changed the roles of this person). The BFF has
 * already cleared the cookies; drop everything cached in this tab and open the sign-in page.
 */
let leaving = false;
function signedOut() {
  if (typeof window === 'undefined' || leaving) return;
  leaving = true;
  window.dispatchEvent(new Event(AUTH_CHANGED));
  window.location.replace('/login?ended=1');
}

/** Calls our auth route handlers (/api/auth/...). */
export async function authApi<T>(path: string, body?: unknown): Promise<T> {
  const res = await fetch(`/api/auth${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body ?? {}),
    credentials: 'same-origin',
  });
  if (!res.ok) throw await ApiError.from(res);
  // Logged in / out / switched account → drop everything cached in this tab. A token refresh is
  // the same person (e.g. after adding a role): just refresh their data.
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(path === '/refresh' ? DATA_CHANGED : AUTH_CHANGED));
  return (res.status === 204 ? undefined : await res.json()) as T;
}
