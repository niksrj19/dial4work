'use client';

import { Card, EmptyState } from '@/components/ui';
import { ActionButton } from '@/features/admin/AdminButtons';
import { LoadError, Pager, Refreshing, Skeleton } from '@/features/admin/ListParts';
import { useApi, useUrlState } from '@/lib/hooks/useApi';
import { useT } from '@/lib/i18n/client';

interface Report {
  id: string;
  reason: string;
  reviewId: string;
  stars: number;
  comment: string | null;
  workerId: string;
  createdAt: string;
}

const LIMIT = 20;

/** Reported reviews waiting for a decision, oldest first, a page at a time. */
export function ModerationAdmin() {
  const { t } = useT();
  const url = useUrlState();
  const offset = Math.max(0, Number(url.get('offset')) || 0);
  const { data, error, loading, reload } = useApi<{ items: Report[]; total: number }>(`/admin/reviews/reports?status=open&limit=${LIMIT}&offset=${offset}`);

  if (error) return <LoadError message={error} onRetry={reload} />;
  if (!data) return <Skeleton rows={4} />;
  if (data.total === 0) return <EmptyState title={t('admin.noReports')} />;
  return (
    <div className="flex flex-col gap-3">
      <Refreshing on={loading} />
      <Pager total={data.total} limit={LIMIT} offset={offset} loading={loading} onChange={(o) => url.set({ offset: o })} />
      <ul className="flex flex-col gap-3">
        {data.items.map((r) => (
          <li key={r.id}>
            <Card className="flex flex-col gap-2">
              <p className="font-bold text-amber-700">{'★'.repeat(r.stars)}</p>
              {r.comment && <p>&ldquo;{r.comment}&rdquo;</p>}
              <p className="text-sm text-muted">Report: {r.reason} · {new Date(r.createdAt).toLocaleDateString('en-IN')}</p>
              <div className="flex gap-2">
                <ActionButton path={`/admin/reviews/reports/${r.id}/resolve`} body={{ action: 'keep' }} label={t('admin.keep')} onDone={reload} />
                <ActionButton path={`/admin/reviews/reports/${r.id}/resolve`} body={{ action: 'hide' }} label={t('admin.hide')} variant="danger" onDone={reload} />
              </div>
            </Card>
          </li>
        ))}
      </ul>
    </div>
  );
}
