import { describe, expect, it } from 'vitest';
import { homeFor } from '@/lib/auth/roles';
import { authorize } from '@/lib/rbac';

const as = (...roles: Parameters<typeof homeFor>[0]) => ({ roles });

describe('authorize (route access rules)', () => {
  it('public pages are open to everyone', () => {
    for (const p of ['/', '/search', '/workers/abc', '/join']) expect(authorize(p, null)).toEqual({ type: 'allow' });
  });

  it('private pages send anonymous visitors to login and remember where they were going', () => {
    expect(authorize('/contacts', null)).toEqual({ type: 'redirect', to: '/login?next=%2Fcontacts' });
    expect(authorize('/worker/leads', null)).toEqual({ type: 'redirect', to: '/login?next=%2Fworker%2Fleads' });
  });

  it('customers cannot open worker or admin pages', () => {
    expect(authorize('/worker', as('customer'))).toEqual({ type: 'redirect', to: '/' });
    expect(authorize('/admin', as('customer'))).toEqual({ type: 'redirect', to: '/' });
    expect(authorize('/contacts', as('customer'))).toEqual({ type: 'allow' });
  });

  it('workers cannot open customer or admin pages', () => {
    expect(authorize('/contacts', as('worker'))).toEqual({ type: 'redirect', to: '/worker' });
    expect(authorize('/admin/settings', as('worker'))).toEqual({ type: 'redirect', to: '/worker' });
    expect(authorize('/worker/onboarding', as('worker'))).toEqual({ type: 'allow' });
  });

  it('staff roles open admin; super_admin opens every staff page', () => {
    expect(authorize('/admin', as('analyst'))).toEqual({ type: 'allow' });
    expect(authorize('/admin/settings', as('ops_admin'))).toEqual({ type: 'allow' });
    expect(authorize('/admin/users', as('super_admin'))).toEqual({ type: 'allow' });
  });

  it('super_admin is NOT automatically a worker', () => {
    expect(authorize('/worker', as('super_admin'))).toEqual({ type: 'redirect', to: '/admin' });
  });

  it('a logged-in user without any role is sent to choose one', () => {
    expect(authorize('/contacts', as())).toEqual({ type: 'redirect', to: '/onboarding/role' });
    expect(authorize('/onboarding/role', as())).toEqual({ type: 'allow' });
  });

  it('logged-in users are sent away from the login page', () => {
    expect(authorize('/login', as('worker'))).toEqual({ type: 'redirect', to: '/worker' });
    expect(authorize('/login', null)).toEqual({ type: 'allow' });
  });

  it('does not match look-alike prefixes', () => {
    expect(authorize('/workers/123', as('customer'))).toEqual({ type: 'allow' }); // public profile, not /worker
    expect(authorize('/administrator', null)).toEqual({ type: 'allow' });
  });
});
