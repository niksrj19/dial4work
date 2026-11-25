export type Role = 'customer' | 'worker' | 'ops_admin' | 'analyst' | 'super_admin';

export const STAFF_ROLES: Role[] = ['ops_admin', 'analyst', 'super_admin'];

export const isStaff = (roles: Role[]) => roles.some((r) => STAFF_ROLES.includes(r));

/** Where a person lands after login, based on their roles. */
export function homeFor(roles: Role[]): string {
  if (roles.length === 0) return '/onboarding/role';
  if (isStaff(roles)) return '/admin';
  if (roles.includes('worker')) return '/worker';
  return '/';
}
