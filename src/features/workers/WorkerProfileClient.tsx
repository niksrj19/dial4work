'use client';

import { useQuery } from '@tanstack/react-query';
import { Avatar, Badge, ButtonLink, Card, EmptyState, Stars } from '@/components/ui';
import { api } from '@/lib/api/client';
import { ApiError } from '@/lib/api/errors';
import type { Role } from '@/lib/auth/roles';
import type { DictKey } from '@/lib/i18n/dictionaries';
import { useT } from '@/lib/i18n/client';
import { pick } from '@/lib/i18n/pick';
import { RevealButton } from '../leads/RevealButton';
import type { PublicWorker, ReviewList } from '../types';
import { TrackView } from './TrackView';

const HOUR = 60 * 60_000;

function ProfileSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true" aria-label="Loading">
      <Card className="flex animate-pulse flex-col gap-4">
        <div className="flex items-center gap-4">
          <span className="h-[72px] w-[72px] rounded-full bg-stone-200" />
          <span className="flex flex-1 flex-col gap-2">
            <span className="h-5 w-1/2 rounded bg-stone-200" />
            <span className="h-3 w-2/3 rounded bg-stone-100" />
            <span className="h-3 w-1/3 rounded bg-stone-100" />
          </span>
        </div>
        <div className="grid grid-cols-3 gap-2">{[0, 1, 2].map((i) => <span key={i} className="h-16 rounded-xl bg-stone-100" />)}</div>
        <span className="h-14 rounded-xl bg-stone-200" />
      </Card>
      {[0, 1].map((i) => <Card key={i} className="h-24 animate-pulse"><span className="block h-4 w-1/3 rounded bg-stone-200" /></Card>)}
    </div>
  );
}

/**
 * A worker's public profile, loaded in the browser and cached for an hour — opening the same
 * worker again (e.g. back from search) is instant. The number itself is never cached here: it is
 * fetched fresh on "Show number".
 */
export function WorkerProfileClient({ id, skillId: skillParam, areaId, roles, returnTo }: { id: string; skillId?: number; areaId?: number; roles: Role[] | null; returnTo: string }) {
  const { t, lang } = useT();
  const worker = useQuery({ queryKey: ['worker', id], queryFn: ({ signal }) => api<PublicWorker>(`/workers/${id}`, { signal }), staleTime: HOUR, gcTime: HOUR });
  const reviews = useQuery({ queryKey: ['worker', id, 'reviews'], queryFn: ({ signal }) => api<ReviewList>(`/workers/${id}/reviews?limit=20`, { signal }), staleTime: HOUR, gcTime: HOUR });

  if (worker.isError) {
    if (worker.error instanceof ApiError && worker.error.status === 404) {
      return <EmptyState title={t('worker.notFound')} action={<ButtonLink href="/">{t('nav.home')}</ButtonLink>} />;
    }
    return <Card><p className="mb-3">{worker.error.message}</p><button className="font-semibold text-brand-700 underline" onClick={() => void worker.refetch()}>{t('common.retry')}</button></Card>;
  }
  if (!worker.data) return <ProfileSkeleton />;

  const w = worker.data;
  const skillId = skillParam || w.skills[0]?.id;
  const items = reviews.data?.items ?? [];
  const tagCounts = items.flatMap((r) => r.tags).reduce<Record<string, number>>((acc, tag) => ({ ...acc, [tag]: (acc[tag] ?? 0) + 1 }), {});

  return (
    <>
      <TrackView workerId={id} skillId={skillId} />
      <Card className="flex flex-col gap-4">
        <div className="flex items-center gap-4">
          <Avatar name={w.name} src={w.photoUrl} size={72} />
          <div className="flex min-w-0 flex-col gap-1">
            <h2 className="text-xl font-bold">{w.name}</h2>
            <p className="text-sm text-muted">
              {w.skills.map((s) => pick(lang, s)).join(', ')}
              {w.experienceBand && ` · ${t(`exp.${w.experienceBand}` as DictKey)}`}
            </p>
            {w.area && <p className="text-sm text-muted">{pick(lang, w.area)}</p>}
            <span>{w.isAvailable ? <Badge tone="success">● {t('worker.available')}</Badge> : <Badge>{t('worker.unavailable')}</Badge>}</span>
          </div>
        </div>
        <dl className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-stone-100 p-3">
            <dt className="sr-only">Rating</dt>
            <dd><Stars value={w.avgRating} size="lg" /></dd>
          </div>
          <div className="rounded-xl bg-stone-100 p-3">
            <dd className="text-2xl font-bold">{w.reviewCount}</dd>
            <dt className="text-xs text-muted">{t('worker.reviews')}</dt>
          </div>
          <div className="rounded-xl bg-stone-100 p-3">
            <dd className="text-2xl font-bold">{w.verifiedJobs}</dd>
            <dt className="text-xs text-muted">{t('worker.verifiedJobs')}</dt>
          </div>
        </dl>
        {skillId && w.isAvailable && (
          <RevealButton workerId={id} workerName={w.name ?? ''} skillId={skillId} areaId={areaId} roles={roles} returnTo={returnTo} />
        )}
      </Card>

      <section className="mt-6 flex flex-col gap-3" aria-labelledby="reviews">
        <h2 id="reviews" className="text-base font-semibold">{t('worker.whatCustomersSay')}</h2>
        {!reviews.data && !reviews.isError && <Card className="h-24 animate-pulse" aria-busy="true"><span className="block h-4 w-1/3 rounded bg-stone-200" /></Card>}
        {Object.keys(tagCounts).length > 0 && (
          <div className="flex flex-wrap gap-2">
            {Object.entries(tagCounts).map(([tag, n]) => (
              <Badge key={tag} tone="brand">{t(`tag.${tag}` as DictKey)} · {n}</Badge>
            ))}
          </div>
        )}
        {reviews.data && items.length === 0 && <p className="text-muted">{t('worker.noReviews')}</p>}
        {items.map((r) => (
          <Card key={r.id} className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold">{r.customerFirstName || '—'}</span>
              <span className="font-bold text-amber-700">{'★'.repeat(r.stars)}</span>
            </div>
            {r.isVerified && <span><Badge tone="success">✔ {t('worker.verified')}</Badge></span>}
            {r.comment && <p className="text-[15px]">{r.comment}</p>}
            {r.workerReply && <p className="rounded-xl bg-stone-100 p-3 text-sm"><b>{w.name}:</b> {r.workerReply}</p>}
          </Card>
        ))}
      </section>
    </>
  );
}
