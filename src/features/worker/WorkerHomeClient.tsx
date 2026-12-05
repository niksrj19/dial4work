'use client';

import Link from 'next/link';
import { Alert, ButtonLink, Card, SectionTitle, Spinner } from '@/components/ui';
import { QueryError } from '@/components/ui/QueryError';
import { FEATURES } from '@/lib/features';
import { useT } from '@/lib/i18n/client';
import { LIST_CACHE_MS, useMine } from '@/lib/query/mine';
import { ModeSwitch } from '../mode/ModeSwitch';
import type { Me, Page, WorkerLead, WorkerProfile } from '../types';
import { AvailabilityToggle } from './AvailabilityToggle';
import { LeadItem } from './LeadItem';
import type { Billing } from './PlanClient';

type Stats = { profileViews: number; reveals: number; jobs: number };

/** Worker home, rendered in the browser. Its five calls run side by side through React Query, cached 5 minutes. */
export function WorkerHomeClient({ userId }: { userId: string }) {
  const { t, lang } = useT();
  const opts = { staleTime: LIST_CACHE_MS };
  const me = useMine<Me>(userId, '/me', opts);
  const profile = useMine<WorkerProfile>(userId, '/workers/me/profile', opts);
  const stats = useMine<Stats>(userId, '/workers/me/stats', opts);
  const pending = useMine<Page<WorkerLead>>(userId, '/workers/me/leads?status=pending&limit=3', opts);
  const billing = useMine<Billing>(userId, '/workers/me/billing', opts);

  const failed = [me, profile, stats, pending, billing].find((q) => q.isError);
  if (failed) return <QueryError error={failed.error} retry={() => void failed.refetch()} />;
  if (!me.data || !profile.data || !stats.data || !pending.data || !billing.data) {
    return (
      <div className="flex justify-center py-16">
        <Spinner />
      </div>
    );
  }
  const [m, p, s, b] = [me.data, profile.data, stats.data, billing.data];
  const freeAll = b.freeTotal + b.bonusLeads;
  const date = (iso: string) => new Date(iso).toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'short' });

  return (
    <>
      <div className="mb-4">
        <ModeSwitch roles={m.roles} current="worker" />
      </div>
      <p className="text-[13px] text-muted">{t('wh.hello')}</p>
      <h1 className="mb-4 text-2xl font-bold tracking-tight">{m.name}</h1>

      {!p.isListed ? (
        <div className="mb-4 flex flex-col gap-3">
          <Alert tone="info">{t('wh.notListed')}</Alert>
          <ButtonLink href="/worker/onboarding" size="lg" full>{t('wh.finish')}</ButtonLink>
        </div>
      ) : (
        FEATURES.workerAvailabilityToggle && (
          <div className="mb-5">
            <AvailabilityToggle initial={p.isAvailable} />
          </div>
        )
      )}

      {b.paymentsEnabled && p.isListed && (
        <Link
          href="/plan"
          className={`mb-5 flex items-center gap-3 rounded-[14px] border p-4 ${
            !b.hasAccess ? 'border-red-200 bg-red-50 text-red-800' : !b.activePlan && b.freeLeft <= 10 ? 'border-amber-200 bg-amber-50 text-amber-900' : 'border-line bg-white'
          }`}
        >
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold">
              {!b.hasAccess
                ? t('wh.hiddenNoPlan')
                : b.activePlan
                  ? t('wh.planActive', { date: date(b.paidUntil ?? b.activePlan.endsAt) })
                  : t('wh.freeLeft', { n: b.freeLeft })}
            </span>
            {b.hasAccess && !b.activePlan && freeAll > 0 && (
              <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuemin={0} aria-valuemax={freeAll} aria-valuenow={b.freeLeft} aria-label={t('wh.freeLeft', { n: b.freeLeft })}>
                <span className="block h-full rounded-full bg-brand-600" style={{ width: `${Math.round((b.freeLeft / freeAll) * 100)}%` }} />
              </span>
            )}
          </span>
          <span className="shrink-0 text-sm font-semibold text-brand-600">{t('wh.seePlan')} →</span>
        </Link>
      )}

      <section aria-labelledby="week" className="mb-6">
        <SectionTitle id="week">{t('wh.thisWeek')}</SectionTitle>
        <dl className="grid grid-cols-3 gap-2">
          {[
            [s.profileViews, t('wh.views')],
            [s.reveals, t('wh.reveals')],
            [s.jobs, t('wh.jobs')],
          ].map(([n, label]) => (
            <Card key={String(label)} className="flex flex-col-reverse gap-0.5 p-3">
              <dt className="text-xs text-muted">{label}</dt>
              <dd className="text-2xl font-bold tracking-tight">{n}</dd>
            </Card>
          ))}
        </dl>
      </section>

      {pending.data.items.length > 0 && (
        <section aria-labelledby="confirm" className="mb-6 flex flex-col gap-3">
          <SectionTitle id="confirm" className="mb-0">{t('wh.confirm')}</SectionTitle>
          {pending.data.items.map((l) => <LeadItem key={l.id} lead={l} />)}
        </section>
      )}

      <Link href="/worker/invite" className="flex items-center justify-between rounded-[14px] border border-brand-200 bg-brand-50 p-4 font-semibold text-brand-700">
        {t('wh.invite')} <span aria-hidden>→</span>
      </Link>
    </>
  );
}
