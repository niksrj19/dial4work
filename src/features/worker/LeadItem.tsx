'use client';

import { useRouter } from 'next/navigation';
import { Alert, Badge, Button, Card } from '@/components/ui';
import { api } from '@/lib/api/client';
import { useAction } from '@/lib/hooks/useAction';
import { useT } from '@/lib/i18n/client';
import { pick } from '@/lib/i18n/pick';
import type { WorkerLead } from '../types';

/** A customer who saw the worker's number, with "Did you do this job?" when still open. */
export function LeadItem({ lead }: { lead: WorkerLead }) {
  const { t, lang } = useT();
  const router = useRouter();
  const confirm = useAction(async (didJob: boolean) => {
    await api(`/leads/${lead.id}/confirm`, { method: 'POST', body: { didJob } });
    router.refresh();
  });
  const when = new Date(lead.revealedAt).toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'short' });

  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-bold">{t('leads.saw', { name: lead.customerName ?? '—' })}</p>
          <p className="text-sm text-muted">{[pick(lang, lead, 'skill'), pick(lang, lead, 'area'), when].filter(Boolean).join(' · ')}</p>
        </div>
        {lead.workerConfirmed === true && <Badge tone="success">{t('leads.done')}</Badge>}
        {lead.workerConfirmed === false && <Badge>{t('outcome.not_hired')}</Badge>}
        {lead.workerConfirmed === null && <Badge tone="warning">{t('leads.pending')}</Badge>}
      </div>
      {lead.workerConfirmed === null && (
        <div className="flex items-center gap-2">
          <span className="flex-1 text-sm">{t('leads.didJob')}</span>
          <Button variant="success" disabled={confirm.pending} onClick={() => confirm.run(true)}>{t('common.yes')}</Button>
          <Button variant="secondary" disabled={confirm.pending} onClick={() => confirm.run(false)}>{t('common.no')}</Button>
        </div>
      )}
      {confirm.error && <Alert>{confirm.error}</Alert>}
    </Card>
  );
}
