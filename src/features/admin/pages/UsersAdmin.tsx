'use client';

import { useEffect, useState } from 'react';
import { Badge, Card, Chip, Input } from '@/components/ui';
import { ActionButton } from '@/features/admin/AdminButtons';
import { LoadError, Pager, Refreshing, Skeleton } from '@/features/admin/ListParts';
import { useApi, useUrlState } from '@/lib/hooks/useApi';
import { useT } from '@/lib/i18n/client';

interface AdminUser {
  id: string;
  name: string | null;
  phone: string | null;
  email: string | null;
  roles: string[];
  status: 'active' | 'suspended';
  createdAt: string;
}
interface Page {
  items: AdminUser[];
  total: number;
  limit: number;
  offset: number;
}

const ROLES = ['worker', 'customer', 'ops_admin', 'analyst', 'super_admin'];
const LIMIT = 25;

/** Users, one page at a time. Search, role and page live in the URL. */
export function UsersAdmin({ canSuspend, myId }: { canSuspend: boolean; myId: string }) {
  const { t } = useT();
  const url = useUrlState();
  const role = ROLES.includes(url.get('role') ?? '') ? url.get('role') : undefined;
  const offset = Math.max(0, Number(url.get('offset')) || 0);
  const [q, setQ] = useState(url.get('q') ?? '');

  // Search after the person stops typing (min 2 letters, as the API requires).
  const [query, setQuery] = useState(url.get('q') ?? '');
  useEffect(() => {
    const id = setTimeout(() => {
      const next = q.trim().length >= 2 ? q.trim() : '';
      if (next !== query) {
        setQuery(next);
        url.set({ q: next, offset: undefined });
      }
    }, 350);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const params = new URLSearchParams({ limit: String(LIMIT), offset: String(offset) });
  if (role) params.set('role', role);
  if (query) params.set('q', query);
  const { data, error, loading, reload } = useApi<Page>(`/admin/users?${params}`);

  return (
    <div className="flex flex-col gap-4">
      <Input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, phone or email" aria-label="Search users" />
      <div className="flex flex-wrap gap-2">
        <Chip active={!role} onClick={() => url.set({ role: undefined, offset: undefined })}>all</Chip>
        {ROLES.map((r) => (
          <Chip key={r} active={role === r} onClick={() => url.set({ role: r, offset: undefined })}>{r}</Chip>
        ))}
      </div>

      {error && <LoadError message={error} onRetry={reload} />}
      {!data && !error && <Skeleton rows={8} />}
      {data && (
        <>
          <Refreshing on={loading} />
          <Pager total={data.total} limit={LIMIT} offset={offset} loading={loading} onChange={(o) => url.set({ offset: o })} />
          {data.items.length === 0 ? (
            <p className="text-sm text-muted">No users match.</p>
          ) : (
            <ul className={`flex flex-col gap-2 ${loading ? 'opacity-60' : ''}`}>
              {data.items.map((u) => (
                <li key={u.id}>
                  <Card className="flex flex-wrap items-center gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{u.name ?? '—'} <span className="font-normal text-muted">{u.phone ?? u.email}</span></p>
                      <p className="flex flex-wrap gap-1">
                        {u.roles.map((r) => <Badge key={r}>{r}</Badge>)}
                        {u.status === 'suspended' && <Badge tone="warning">suspended</Badge>}
                        <span className="text-xs text-muted">joined {new Date(u.createdAt).toLocaleDateString('en-IN')}</span>
                      </p>
                    </div>
                    {canSuspend && u.id !== myId && (
                      u.status === 'active' ? (
                        <ActionButton path={`/admin/users/${u.id}/status`} method="PATCH" body={{ status: 'suspended', reason: 'admin panel' }} label={t('admin.suspend')} variant="danger" confirmText={`${t('admin.suspend')} ${u.name ?? ''}?`} onDone={reload} />
                      ) : (
                        <ActionButton path={`/admin/users/${u.id}/status`} method="PATCH" body={{ status: 'active' }} label={t('admin.activate')} variant="success" onDone={reload} />
                      )
                    )}
                  </Card>
                </li>
              ))}
            </ul>
          )}
          {data.total > LIMIT && <Pager total={data.total} limit={LIMIT} offset={offset} loading={loading} onChange={(o) => { url.set({ offset: o }); window.scrollTo({ top: 0 }); }} />}
        </>
      )}
    </div>
  );
}
