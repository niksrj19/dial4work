import { notFound } from 'next/navigation';
import { AppShell } from '@/components/layout/AppShell';
import { Avatar, Badge, Card, Stars } from '@/components/ui';
import { RevealButton } from '@/features/leads/RevealButton';
import { getPublicWorker, getWorkerReviews } from '@/features/workers/api';
import { TrackView } from '@/features/workers/TrackView';
import { getSession } from '@/lib/api/server';
import { ApiError } from '@/lib/api/errors';
import type { DictKey } from '@/lib/i18n/dictionaries';
import { getT } from '@/lib/i18n/server';
import { pick } from '@/lib/i18n/pick';

export default async function WorkerProfilePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const { t, lang } = await getT();

  const worker = await getPublicWorker(id).catch((err) => {
    if (err instanceof ApiError && err.status === 404) notFound();
    throw err;
  });
  const [reviews, session] = await Promise.all([getWorkerReviews(id), getSession()]);

  const skillId = Number(sp.skillId) || worker.skills[0]?.id;
  const areaId = Number(sp.areaId) || undefined;
  const returnTo = `/workers/${id}?${new URLSearchParams({ ...(sp.skillId && { skillId: sp.skillId }), ...(sp.areaId && { areaId: sp.areaId }) })}`;
  const tagCounts = reviews.items.flatMap((r) => r.tags).reduce<Record<string, number>>((acc, tag) => ({ ...acc, [tag]: (acc[tag] ?? 0) + 1 }), {});

  return (
    <AppShell back={true} title={worker.name ?? ''}>
      <TrackView workerId={id} skillId={skillId} />
      <Card className="flex flex-col gap-4">
        <div className="flex items-center gap-4">
          <Avatar name={worker.name} src={worker.photoUrl} size={72} />
          <div className="flex min-w-0 flex-col gap-1">
            <h2 className="text-xl font-bold">{worker.name}</h2>
            <p className="text-sm text-muted">
              {worker.skills.map((s) => pick(lang, s)).join(', ')}
              {worker.experienceBand && ` · ${t(`exp.${worker.experienceBand}` as DictKey)}`}
            </p>
            {worker.area && <p className="text-sm text-muted">{pick(lang, worker.area)}</p>}
            <span>{worker.isAvailable ? <Badge tone="success">● {t('worker.available')}</Badge> : <Badge>{t('worker.unavailable')}</Badge>}</span>
          </div>
        </div>
        <dl className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-stone-100 p-3">
            <dt className="sr-only">Rating</dt>
            <dd><Stars value={worker.avgRating} size="lg" /></dd>
          </div>
          <div className="rounded-xl bg-stone-100 p-3">
            <dd className="text-2xl font-bold">{worker.reviewCount}</dd>
            <dt className="text-xs text-muted">{t('worker.reviews')}</dt>
          </div>
          <div className="rounded-xl bg-stone-100 p-3">
            <dd className="text-2xl font-bold">{worker.verifiedJobs}</dd>
            <dt className="text-xs text-muted">{t('worker.verifiedJobs')}</dt>
          </div>
        </dl>
        {skillId && worker.isAvailable && (
          <RevealButton workerId={id} workerName={worker.name ?? ''} skillId={skillId} areaId={areaId} roles={session?.roles ?? null} returnTo={returnTo} />
        )}
      </Card>

      <section className="mt-6 flex flex-col gap-3" aria-labelledby="reviews">
        <h2 id="reviews" className="text-base font-semibold">{t('worker.whatCustomersSay')}</h2>
        {Object.keys(tagCounts).length > 0 && (
          <div className="flex flex-wrap gap-2">
            {Object.entries(tagCounts).map(([tag, n]) => (
              <Badge key={tag} tone="brand">{t(`tag.${tag}` as DictKey)} · {n}</Badge>
            ))}
          </div>
        )}
        {reviews.items.length === 0 && <p className="text-muted">{t('worker.noReviews')}</p>}
        {reviews.items.map((r) => (
          <Card key={r.id} className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold">{r.customerFirstName || '—'}</span>
              <span className="font-bold text-amber-700">{'★'.repeat(r.stars)}</span>
            </div>
            {r.isVerified && <span><Badge tone="success">✔ {t('worker.verified')}</Badge></span>}
            {r.comment && <p className="text-[15px]">{r.comment}</p>}
            {r.workerReply && <p className="rounded-xl bg-stone-100 p-3 text-sm"><b>{worker.name}:</b> {r.workerReply}</p>}
          </Card>
        ))}
      </section>
    </AppShell>
  );
}
