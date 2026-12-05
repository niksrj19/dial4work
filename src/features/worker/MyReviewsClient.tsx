'use client';

import { Badge, Card, EmptyState, Stars } from '@/components/ui';
import type { DictKey } from '@/lib/i18n/dictionaries';
import { useT } from '@/lib/i18n/client';
import { LIST_CACHE_MS, useMine } from '@/lib/query/mine';
import type { ReviewList } from '../types';
import { ReviewActions } from './ReviewActions';

function ReviewsSkeleton() {
  return (
    <div className="flex flex-col gap-3" aria-busy="true" aria-label="Loading">
      <Card className="mb-2 flex h-[132px] animate-pulse items-center gap-5">
        <span className="h-16 w-24 rounded bg-slate-200" />
        <span className="flex flex-1 flex-col gap-2">{[0, 1, 2, 3, 4].map((i) => <span key={i} className="h-2 rounded-full bg-slate-100" />)}</span>
      </Card>
      {[0, 1, 2].map((i) => (
        <Card key={i} className="flex h-28 animate-pulse flex-col gap-2">
          <span className="h-4 w-1/3 rounded bg-slate-200" />
          <span className="h-3 w-2/3 rounded bg-slate-100" />
        </Card>
      ))}
    </div>
  );
}

/** The worker's own ratings and reviews, loaded in the browser through the 30-minute cache. */
export function MyReviewsClient({ userId }: { userId: string }) {
  const { t } = useT();
  const q = useMine<ReviewList>(userId, `/workers/${userId}/reviews?limit=50`, { staleTime: LIST_CACHE_MS });

  if (q.isError) {
    return <Card><p className="mb-3">{q.error.message}</p><button className="font-semibold text-brand-700 underline" onClick={() => void q.refetch()}>{t('common.retry')}</button></Card>;
  }
  if (!q.data) return <ReviewsSkeleton />;
  const reviews = q.data;
  const s = reviews.summary;
  const bars = [5, 4, 3, 2, 1].map((n) => ({ n, count: s[`s${n}` as 's5'] }));

  return (
    <>
      <Card className="mb-5 flex items-center gap-5">
        <div className="flex w-24 flex-col items-center">
          <Stars value={s.avg} size="lg" />
          <span className="text-xs text-muted">{t('search.reviews', { n: s.total })}</span>
        </div>
        <ul className="flex flex-1 flex-col gap-1">
          {bars.map((b) => (
            <li key={b.n} className="flex items-center gap-2 text-xs text-muted">
              <span className="w-3">{b.n}</span>
              <span className="h-2 flex-1 rounded-full bg-slate-100">
                <span className="block h-2 rounded-full bg-brand-600" style={{ width: `${s.total ? (b.count / s.total) * 100 : 0}%` }} />
              </span>
              <span className="w-6 text-right">{b.count}</span>
            </li>
          ))}
        </ul>
      </Card>

      {reviews.items.length === 0 ? (
        <EmptyState title={t('worker.noReviews')} />
      ) : (
        <ul className="flex flex-col gap-3">
          {reviews.items.map((r) => (
            <li key={r.id}>
              <Card className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold">{r.customerFirstName || '—'}</span>
                  <span className="font-bold text-amber-700">{'★'.repeat(r.stars)}</span>
                </div>
                {r.isVerified && <span><Badge tone="success">✔ {t('worker.verified')}</Badge></span>}
                {r.tags.length > 0 && <p className="text-sm text-muted">{r.tags.map((tag) => t(`tag.${tag}` as DictKey)).join(' · ')}</p>}
                {r.comment && <p>{r.comment}</p>}
                {r.workerReply && <p className="rounded-xl bg-slate-100 p-3 text-sm"><b>{t('reviews.yourReply')}:</b> {r.workerReply}</p>}
                <ReviewActions reviewId={r.id} hasReply={!!r.workerReply} />
              </Card>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
