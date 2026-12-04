import { homeFor, isStaff, type Role } from './auth/roles';

/**
 * Route access rules — the single place that says who may open which page.
 * First matching prefix wins. Pages not listed are public.
 * The backend enforces the same roles on every API call; this only decides what to render.
 */
export interface RouteRule {
  prefix: string;
  /** null = any logged-in user */
  roles: Role[] | null;
}

export const ROUTE_RULES: RouteRule[] = [
  { prefix: '/admin', roles: ['ops_admin', 'analyst', 'super_admin'] },
  { prefix: '/worker', roles: ['worker'] },
  { prefix: '/plan', roles: ['worker'] },
  { prefix: '/contacts', roles: ['customer'] },
  { prefix: '/onboarding', roles: null },
  { prefix: '/account', roles: null },
  { prefix: '/notifications', roles: null },
];

/** Pages a logged-in user should not see (e.g. login) — sent home instead. */
const GUEST_ONLY = ['/login'];

export type Decision = { type: 'allow' } | { type: 'redirect'; to: string };

export function authorize(pathname: string, session: { roles: Role[] } | null): Decision {
  if (GUEST_ONLY.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    return session ? { type: 'redirect', to: homeFor(session.roles) } : { type: 'allow' };
  }

  const rule = ROUTE_RULES.find((r) => pathname === r.prefix || pathname.startsWith(`${r.prefix}/`));
  if (!rule) return { type: 'allow' };
  if (!session) return { type: 'redirect', to: `/login?next=${encodeURIComponent(pathname)}` };
  if (rule.roles === null) return { type: 'allow' };

  const allowed =
    rule.roles.some((r) => session.roles.includes(r)) ||
    // super_admin may open every staff page (same rule as the backend)
    (rule.roles.some((r) => r !== 'customer' && r !== 'worker') && session.roles.includes('super_admin'));
  if (allowed) return { type: 'allow' };

  // Logged in but without a role yet → choose one; otherwise go to their own home.
  if (session.roles.length === 0) return { type: 'redirect', to: '/onboarding/role' };
  const home = homeFor(session.roles);
  return { type: 'redirect', to: home === pathname ? '/' : home };
}

export const canSeeAdmin = (roles: Role[]) => isStaff(roles);
