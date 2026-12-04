'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Alert, Avatar, Badge, Button, Card } from '@/components/ui';
import { api } from '@/lib/api/client';
import { useAction } from '@/lib/hooks/useAction';
import { useT } from '@/lib/i18n/client';
import { pick } from '@/lib/i18n/pick';
import type { CustomerLead } from '../types';

/** One contacted worker: outcome buttons ("Did you hire?") and the rate link when allowed. */
export function ContactItem({ lead }: { lead: CustomerLead }) {
  const { t, lang } = useT();
  const router = useRouter();
  const setOutcome = useAction(async (outcome: 'hired' | 'not_hired' | 'not_reached') => {
    await api(`/leads/${lead.id}/outcome`, { method: 'POST', body: { outcome } });
    router.refresh();
  });
  const date = new Date(lead.revealedAt).toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'short' });

  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <Avatar name={lead.workerName} size={44} />
        <div className="min-w-0 flex-1">
          <Link href={`/workers/${lead.workerId}`} className="font-bold hover:underline">{lead.workerName}</Link>
          <p className="text-sm text-muted">{pick(lang, lead, 'skill')} · {date}</p>
        </div>
        {lead.workerPhone && (
          <a href={`tel:${lead.workerPhone}`} className="rounded-xl border border-stone-300 px-3 py-2 text-sm font-semibold">{t('worker.call')}</a>
        )}
      </div>

      {!lead.outcome ? (
        <div className="flex flex-col gap-2">
          <p className="text-[15px] font-semibold">{t('contacts.didHire', { name: lead.workerName ?? '' })}</p>
          <div className="grid grid-cols-3 gap-2">
            <Button variant="success" disabled={setOutcome.pending} onClick={() => setOutcome.run('hired')}>{t('contacts.hired')}</Button>
            <Button variant="secondary" disabled={setOutcome.pending} onClick={() => setOutcome.run('not_hired')}>{t('contacts.notHired')}</Button>
            <Button variant="secondary" disabled={setOutcome.pending} onClick={() => setOutcome.run('not_reached')} className="text-sm">{t('contacts.notReached')}</Button>
          </div>
          {setOutcome.error && <Alert>{setOutcome.error}</Alert>}
        </div>
      ) : (
        <div className="flex items-center justify-between gap-2">
          <Badge tone={lead.outcome === 'hired' ? 'success' : 'neutral'}>{t(`outcome.${lead.outcome}`)}</Badge>
          {lead.stars ? (
            <span className="text-sm font-semibold text-amber-700">{t('contacts.rated', { stars: lead.stars })}</span>
          ) : lead.workerRatedRecently ? (
            <span className="text-xs text-muted">{t('contacts.ratedWorker')}</span>
          ) : lead.canReview ? (
            <Link href={`/contacts/${lead.id}/rate?name=${encodeURIComponent(lead.workerName ?? '')}`} className="rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white">
              {t('contacts.rateNow')}
            </Link>
          ) : lead.outcome === 'hired' ? (
            <span className="text-xs text-muted">{t('contacts.rateLater')}</span>
          ) : null}
        </div>
      )}
    </Card>
  );
}
