import { redirect } from 'next/navigation';
import { AppShell } from '@/components/layout/AppShell';
import { AdminTabs } from '@/features/admin/AdminTabs';
import { isStaff } from '@/lib/auth/roles';
import { getSession } from '@/lib/api/server';
import type { DictKey } from '@/lib/i18n/dictionaries';
import { getT } from '@/lib/i18n/server';

const TABS: { href: string; label: DictKey; ops?: boolean }[] = [
  { href: '/admin', label: 'admin.analytics' },
  { href: '/admin/moderation', label: 'admin.moderation', ops: true },
  { href: '/admin/users', label: 'admin.users' },
  { href: '/admin/payments', label: 'admin.payments' },
  { href: '/admin/referrals', label: 'admin.referrals' },
  { href: '/admin/catalog', label: 'admin.catalog', ops: true },
  { href: '/admin/locations', label: 'admin.locations', ops: true },
  { href: '/admin/settings', label: 'admin.settings', ops: true },
];

/** Staff only. Middleware already checks; this is a second check in case middleware is bypassed. */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session || !isStaff(session.roles)) redirect('/');
  const { t } = await getT();
  const isOps = session.roles.includes('ops_admin') || session.roles.includes('super_admin');
  return (
    <AppShell title={t('admin.title')} wide>
      <AdminTabs tabs={TABS.filter((tab) => !tab.ops || isOps).map((tab) => ({ href: tab.href, label: t(tab.label) }))} />
      {children}
    </AppShell>
  );
}
