'use client';

import Link from 'next/link';
import { Chip, EmptyState, Spinner } from '@/components/ui';
import { QueryError } from '@/components/ui/QueryError';
import { useT } from '@/lib/i18n/client';
import { LIST_CACHE_MS, useMine } from '@/lib/query/mine';
import type { Page, WorkerLead } from '../types';
import { LeadItem } from './LeadItem';

export const LEAD_FILTERS = ['all', 'pending', 'done'] as const;
export type LeadFilter = (typeof LEAD_FILTERS)[number];

/** The worker's leads, loaded in the browser through React Query (5 minutes, per filter). */
export function WorkerLeadsClient({ userId, status }: { userId: string; status: LeadFilter }) {
  const { t } = useT();
  const leads = useMine<Page<WorkerLead>>(userId, `/workers/me/leads?status=${status}&limit=50`, { staleTime: LIST_CACHE_MS });

  return (
    <>
      <div className="mb-4 flex gap-2">
        {LEAD_FILTERS.map((f) => (
          <Link key={f} href={`/worker/leads?status=${f}`} scroll={false}>
            <Chip active={status === f}>{t(`leads.${f}`)}</Chip>
          </Link>
        ))}
      </div>
      {leads.isError ? (
        <QueryError error={leads.error} retry={() => void leads.refetch()} />
      ) : !leads.data ? (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      ) : leads.data.items.length === 0 ? (
        <EmptyState title={t('leads.empty')} />
      ) : (
        <ul className="flex flex-col gap-3">
          {leads.data.items.map((l) => <li key={l.id}><LeadItem lead={l} /></li>)}
        </ul>
      )}
    </>
  );
}
