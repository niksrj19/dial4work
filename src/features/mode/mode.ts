import type { Role } from '@/lib/auth/roles';

/**
 * Someone who is a worker can also hire. "Mode" says which side of the app they're using:
 * the worker tabs (Home, Leads, Profile, Account) or the customer tabs (Home, My contacts, Account).
 * Remembered on the device; the page being viewed wins when it clearly belongs to one side.
 */
export type Mode = 'worker' | 'customer';
export const MODE_COOKIE = 'sm_mode';

/** Pages that belong to the customer side (search, profiles, contacts, home). */
const CUSTOMER_PATHS = ['/contacts', '/search', '/workers/'];

export function modeFor(roles: Role[] | null, saved: string | undefined, pathname: string): Mode {
  if (!roles?.includes('worker')) return 'customer';
  if (pathname.startsWith('/worker') && !pathname.startsWith('/workers/')) return 'worker';
  if (pathname === '/' || CUSTOMER_PATHS.some((p) => pathname.startsWith(p))) return 'customer';
  return saved === 'customer' ? 'customer' : 'worker';
}
