import { AppShell } from '@/components/layout/AppShell';
import { Badge, Card, EmptyState, Stars } from '@/components/ui';
import type { ReviewList } from '@/features/types';
import { ReviewActions } from '@/features/worker/ReviewActions';
import { getSession, serverApi } from '@/lib/api/server';
import type { DictKey } from '@/lib/i18n/dictionaries';
import { getT } from '@/lib/i18n/server';

export default async function WorkerReviewsPage() {
  const session = await getSession();
  const [{ t }, reviews] = await Promise.all([getT(), serverApi<ReviewList>(`/workers/${session!.userId}/reviews?limit=50`, { cache: 'no-store' })]);
  const s = reviews.summary;
  const bars = [5, 4, 3, 2, 1].map((n) => ({ n, count: s[`s${n}` as 's5'] }));

  return (
    <AppShell title={t('reviews.title')}>
      <Card className="mb-5 flex items-center gap-5">
        <div className="flex w-24 flex-col items-center">
          <Stars value={s.avg} size="lg" />
          <span className="text-xs text-muted">{t('search.reviews', { n: s.total })}</span>
        </div>
        <ul className="flex flex-1 flex-col gap-1">
          {bars.map((b) => (
            <li key={b.n} className="flex items-center gap-2 text-xs text-muted">
              <span className="w-3">{b.n}</span>
              <span className="h-2 flex-1 rounded-full bg-stone-100">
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
                {r.workerReply && <p className="rounded-xl bg-stone-100 p-3 text-sm"><b>{t('reviews.yourReply')}:</b> {r.workerReply}</p>}
                <ReviewActions reviewId={r.id} hasReply={!!r.workerReply} />
              </Card>
            </li>
          ))}
        </ul>
      )}
    </AppShell>
  );
}
