import { AppShell } from '@/components/layout/AppShell';
import { LEAD_FILTERS, type LeadFilter } from '@/features/worker/leadFilters';
import { WorkerLeadsClient } from '@/features/worker/WorkerLeadsClient';
import { getSession } from '@/lib/api/server';
import { getT } from '@/lib/i18n/server';

/** Worker leads. The server sends the frame only; the list loads in the browser, cached 5 minutes. */
export default async function WorkerLeadsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const [sp, { t }, session] = await Promise.all([searchParams, getT(), getSession()]);
  const status: LeadFilter = LEAD_FILTERS.includes(sp.status as LeadFilter) ? (sp.status as LeadFilter) : 'all';
  return (
    <AppShell title={t('leads.title')}>
      <p className="mb-3 text-sm text-muted">{t('leads.subtitle')}</p>
      <WorkerLeadsClient userId={session!.userId} status={status} />
    </AppShell>
  );
}
