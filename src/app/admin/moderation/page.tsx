import { Card, EmptyState } from '@/components/ui';
import { ActionButton } from '@/features/admin/AdminButtons';
import { serverApi } from '@/lib/api/server';
import { getT } from '@/lib/i18n/server';

interface Report {
  id: string;
  reason: string;
  reviewId: string;
  stars: number;
  comment: string | null;
  workerId: string;
  createdAt: string;
}

export default async function ModerationPage() {
  const [{ t }, reports] = await Promise.all([getT(), serverApi<{ items: Report[] }>('/admin/reviews/reports?status=open')]);
  if (reports.items.length === 0) return <EmptyState title={t('admin.noReports')} />;
  return (
    <ul className="flex flex-col gap-3">
      {reports.items.map((r) => (
        <li key={r.id}>
          <Card className="flex flex-col gap-2">
            <p className="font-bold text-amber-700">{'★'.repeat(r.stars)}</p>
            {r.comment && <p>&ldquo;{r.comment}&rdquo;</p>}
            <p className="text-sm text-muted">Report: {r.reason}</p>
            <div className="flex gap-2">
              <ActionButton path={`/admin/reviews/reports/${r.id}/resolve`} body={{ action: 'keep' }} label={t('admin.keep')} />
              <ActionButton path={`/admin/reviews/reports/${r.id}/resolve`} body={{ action: 'hide' }} label={t('admin.hide')} variant="danger" />
            </div>
          </Card>
        </li>
      ))}
    </ul>
  );
}
