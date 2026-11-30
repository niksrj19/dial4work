import Link from 'next/link';
import { AppShell } from '@/components/layout/AppShell';
import { Alert, ButtonLink, Card } from '@/components/ui';
import type { Me, Page, WorkerLead, WorkerProfile } from '@/features/types';
import { AvailabilityToggle } from '@/features/worker/AvailabilityToggle';
import { FEATURES } from '@/lib/features';
import { LeadItem } from '@/features/worker/LeadItem';
import type { Billing } from '@/features/worker/PlanClient';
import { ModeSwitch } from '@/features/mode/ModeSwitch';
import { serverApi } from '@/lib/api/server';
import { getT } from '@/lib/i18n/server';

/** Worker home (worker role only — lib/rbac.ts). All personal → no-store. */
export default async function WorkerHomePage() {
  const [{ t, lang }, me, profile, stats, pending, billing] = await Promise.all([
    getT(),
    serverApi<Me>('/me'),
    serverApi<WorkerProfile>('/workers/me/profile'),
    serverApi<{ profileViews: number; reveals: number; jobs: number }>('/workers/me/stats'),
    serverApi<Page<WorkerLead>>('/workers/me/leads?status=pending&limit=3'),
    serverApi<Billing>('/workers/me/billing'),
  ]);
  const date = (iso: string) => new Date(iso).toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'short' });

  return (
    <AppShell>
      <div className="mb-4">
        <ModeSwitch roles={me.roles} current="worker" />
      </div>
      <p className="text-sm text-muted">{t('wh.hello')}</p>
      <h1 className="mb-4 text-2xl font-bold">{me.name}</h1>

      {!profile.isListed ? (
        <div className="mb-4 flex flex-col gap-3">
          <Alert tone="info">{t('wh.notListed')}</Alert>
          <ButtonLink href="/worker/onboarding" size="lg" full>{t('wh.finish')}</ButtonLink>
        </div>
      ) : (
        FEATURES.workerAvailabilityToggle && (
          <div className="mb-5">
            <AvailabilityToggle initial={profile.isAvailable} />
          </div>
        )
      )}

      {billing.paymentsEnabled && profile.isListed && (
        <Link
          href="/worker/plan"
          className={`mb-5 flex items-center justify-between gap-3 rounded-2xl border p-4 font-semibold ${
            !billing.hasAccess ? 'border-red-200 bg-red-50 text-red-800' : !billing.activePlan && billing.freeLeft <= 10 ? 'border-amber-200 bg-amber-50 text-amber-900' : 'border-stone-200 bg-white'
          }`}
        >
          <span>
            {!billing.hasAccess
              ? t('wh.hiddenNoPlan')
              : billing.activePlan
                ? t('wh.planActive', { date: date(billing.paidUntil ?? billing.activePlan.endsAt) })
                : t('wh.freeLeft', { n: billing.freeLeft })}
          </span>
          <span className="shrink-0 text-sm text-brand-700">{t('wh.seePlan')} →</span>
        </Link>
      )}

      <section aria-labelledby="week" className="mb-6">
        <h2 id="week" className="mb-2 font-semibold">{t('wh.thisWeek')}</h2>
        <dl className="grid grid-cols-3 gap-2">
          {[
            [stats.profileViews, t('wh.views')],
            [stats.reveals, t('wh.reveals')],
            [stats.jobs, t('wh.jobs')],
          ].map(([n, label]) => (
            <Card key={String(label)} className="flex flex-col items-center gap-1 p-3 text-center">
              <dd className="text-2xl font-bold">{n}</dd>
              <dt className="text-xs text-muted">{label}</dt>
            </Card>
          ))}
        </dl>
      </section>

      {pending.items.length > 0 && (
        <section aria-labelledby="confirm" className="mb-6 flex flex-col gap-3">
          <h2 id="confirm" className="font-semibold">{t('wh.confirm')}</h2>
          {pending.items.map((l) => <LeadItem key={l.id} lead={l} />)}
        </section>
      )}

      <Link href="/worker/invite" className="flex items-center justify-between rounded-2xl border border-brand-200 bg-brand-50 p-4 font-semibold text-brand-700">
        {t('wh.invite')} <span aria-hidden>→</span>
      </Link>
    </AppShell>
  );
}
