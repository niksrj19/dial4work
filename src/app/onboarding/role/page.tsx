import { redirect } from 'next/navigation';
import { AppShell } from '@/components/layout/AppShell';
import { ChooseRole } from '@/features/auth/ChooseRole';
import type { Me } from '@/features/types';
import { homeFor } from '@/lib/auth/roles';
import { serverApi } from '@/lib/api/server';
import { getT } from '@/lib/i18n/server';

export default async function ChooseRolePage({ searchParams }: { searchParams: Promise<{ next?: string; ref?: string }> }) {
  const [sp, { t }, me] = await Promise.all([searchParams, getT(), serverApi<Me>('/me')]);
  // Already has a role? This screen is only for brand-new accounts.
  if (me.roles.length > 0) redirect(homeFor(me.roles));
  return (
    <AppShell nav={false}>
      <div className="mx-auto max-w-md">
        <h1 className="mb-5 text-2xl font-bold">{t('role.title')}</h1>
        <ChooseRole initialName={me.name ?? ''} next={sp.next} refCode={sp.ref} hasPhone={me.phoneVerified || !me.phoneVerificationRequired} />
      </div>
    </AppShell>
  );
}
