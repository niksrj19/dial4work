'use client';

import { Alert, Button, Card, cx } from '@/components/ui';

/** "1–50 of 1,240" with Previous / Next. Hidden when everything fits on one page. */
export function Pager({ total, limit, offset, onChange, loading }: { total: number; limit: number; offset: number; onChange: (offset: number) => void; loading?: boolean }) {
  if (total <= limit && offset === 0) return total > 0 ? <p className="text-sm text-muted">{total.toLocaleString('en-IN')} total</p> : null;
  const from = total === 0 ? 0 : offset + 1;
  const to = Math.min(offset + limit, total);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-sm text-muted" aria-live="polite">
        {from.toLocaleString('en-IN')}–{to.toLocaleString('en-IN')} of {total.toLocaleString('en-IN')}
      </span>
      <div className="ml-auto flex gap-2">
        <Button variant="secondary" disabled={loading || offset === 0} onClick={() => onChange(Math.max(0, offset - limit))}>‹ Previous</Button>
        <Button variant="secondary" disabled={loading || to >= total} onClick={() => onChange(offset + limit)}>Next ›</Button>
      </div>
    </div>
  );
}

/** Grey placeholder blocks shown while the first data loads. */
export function Skeleton({ rows = 5, className }: { rows?: number; className?: string }) {
  return (
    <div className={cx('flex flex-col gap-2', className)} aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }, (_, i) => (
        <Card key={i} className="animate-pulse">
          <div className="h-4 w-1/3 rounded bg-slate-200" />
          <div className="mt-2 h-3 w-1/2 rounded bg-slate-100" />
        </Card>
      ))}
    </div>
  );
}

/** Dashboard-shaped placeholder: tiles and two chart areas. */
export function DashboardSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true" aria-label="Loading">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => (
          <Card key={i} className="animate-pulse"><div className="h-3 w-1/2 rounded bg-slate-100" /><div className="mt-3 h-7 w-2/3 rounded bg-slate-200" /></Card>
        ))}
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {[0, 1].map((i) => <Card key={i} className="h-56 animate-pulse"><div className="h-full rounded bg-slate-100" /></Card>)}
      </div>
    </div>
  );
}

/** Error with a retry button. */
export function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-start gap-2">
      <Alert>{message}</Alert>
      <Button variant="secondary" onClick={onRetry}>Try again</Button>
    </div>
  );
}

/** Thin bar at the top of a list while a new page / filter loads over the old data. */
export function Refreshing({ on }: { on: boolean }) {
  return <div className={cx('h-0.5 rounded bg-brand-600 transition-opacity', on ? 'animate-pulse opacity-100' : 'opacity-0')} aria-hidden />;
}
