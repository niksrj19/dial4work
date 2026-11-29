import Link from 'next/link';
import { AppShell } from '@/components/layout/AppShell';
import { Alert, ButtonLink, Card } from '@/components/ui';
import type { Me, Page, WorkerLead, WorkerProfile } from '@/features/types';
import { AvailabilityToggle } from '@/features/worker/AvailabilityToggle';
import { FEATURES } from '@/lib/features';
import { LeadItem } from '@/features/worker/LeadItem';
import { ModeSwitch } from '@/features/mode/ModeSwitch';
import { serverApi } from '@/lib/api/server';
import { getT } from '@/lib/i18n/server';

/** Worker home (worker role only — lib/rbac.ts). All personal → no-store. */
export default async function WorkerHomePage() {
  const [{ t }, me, profile, stats, pending] = await Promise.all([
    getT(),
    serverApi<Me>('/me'),
    serverApi<WorkerProfile>('/workers/me/profile'),
    serverApi<{ profileViews: number; reveals: number; jobs: number }>('/workers/me/stats'),
    serverApi<Page<WorkerLead>>('/workers/me/leads?status=pending&limit=3'),
  ]);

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
