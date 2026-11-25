import Link from 'next/link';
import { Badge, Card, Chip } from '@/components/ui';
import { ActionButton } from '@/features/admin/AdminButtons';
import { getSession, serverApi } from '@/lib/api/server';
import { getT } from '@/lib/i18n/server';

interface AdminUser {
  id: string;
  name: string | null;
  phone: string | null;
  roles: string[];
  status: 'active' | 'suspended';
  createdAt: string;
}

const ROLES = ['worker', 'customer', 'ops_admin', 'analyst', 'super_admin'];

export default async function AdminUsersPage({ searchParams }: { searchParams: Promise<{ role?: string }> }) {
  const sp = await searchParams;
  const role = ROLES.includes(sp.role ?? '') ? sp.role : undefined;
  const [{ t }, session, users] = await Promise.all([getT(), getSession(), serverApi<{ items: AdminUser[]; total: number }>(`/admin/users?limit=50${role ? `&role=${role}` : ''}`)]);
  const canSuspend = session?.roles.some((r) => r === 'ops_admin' || r === 'super_admin');

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        <Link href="/admin/users"><Chip active={!role}>all</Chip></Link>
        {ROLES.map((r) => <Link key={r} href={`/admin/users?role=${r}`}><Chip active={role === r}>{r}</Chip></Link>)}
      </div>
      <p className="text-sm text-muted">{users.total}</p>
      <ul className="flex flex-col gap-2">
        {users.items.map((u) => (
          <li key={u.id}>
            <Card className="flex flex-wrap items-center gap-3">
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{u.name ?? '—'} <span className="font-normal text-muted">{u.phone}</span></p>
                <p className="flex flex-wrap gap-1">{u.roles.map((r) => <Badge key={r}>{r}</Badge>)} {u.status === 'suspended' && <Badge tone="warning">suspended</Badge>}</p>
              </div>
              {canSuspend && u.id !== session?.userId && (
                u.status === 'active' ? (
                  <ActionButton path={`/admin/users/${u.id}/status`} method="PATCH" body={{ status: 'suspended', reason: 'admin panel' }} label={t('admin.suspend')} variant="danger" confirmText={`${t('admin.suspend')} ${u.name ?? ''}?`} />
                ) : (
                  <ActionButton path={`/admin/users/${u.id}/status`} method="PATCH" body={{ status: 'active' }} label={t('admin.activate')} variant="success" />
                )
              )}
            </Card>
          </li>
        ))}
      </ul>
    </div>
  );
}
