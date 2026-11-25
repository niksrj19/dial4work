import Link from 'next/link';
import { AppShell } from '@/components/layout/AppShell';
import { Chip, EmptyState } from '@/components/ui';
import type { Page, WorkerLead } from '@/features/types';
import { LeadItem } from '@/features/worker/LeadItem';
import { serverApi } from '@/lib/api/server';
import { getT } from '@/lib/i18n/server';

const FILTERS = ['all', 'pending', 'done'] as const;

export default async function WorkerLeadsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const sp = await searchParams;
  const status = FILTERS.includes(sp.status as (typeof FILTERS)[number]) ? sp.status! : 'all';
  const [{ t }, leads] = await Promise.all([getT(), serverApi<Page<WorkerLead>>(`/workers/me/leads?status=${status}&limit=50`)]);

  return (
    <AppShell title={t('leads.title')}>
      <p className="mb-3 text-sm text-muted">{t('leads.subtitle')}</p>
      <div className="mb-4 flex gap-2">
        {FILTERS.map((f) => (
          <Link key={f} href={`/worker/leads?status=${f}`}>
            <Chip active={status === f}>{t(`leads.${f}`)}</Chip>
          </Link>
        ))}
      </div>
      {leads.items.length === 0 ? (
        <EmptyState title={t('leads.empty')} />
      ) : (
        <ul className="flex flex-col gap-3">
          {leads.items.map((l) => <li key={l.id}><LeadItem lead={l} /></li>)}
        </ul>
      )}
    </AppShell>
  );
}
