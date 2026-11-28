'use client';

import { useState } from 'react';
import { Button } from '@/components/ui';
import { DashboardSkeleton, LoadError, Refreshing } from '@/features/admin/ListParts';
import type { Dashboard as Data } from '@/features/admin/analytics/api';
import { Dashboard } from '@/features/admin/analytics/Dashboard';
import { Filters } from '@/features/admin/analytics/Filters';
import { PERIODS } from '@/features/admin/analytics/periods';
import { api } from '@/lib/api/client';
import { useApi, useUrlState } from '@/lib/hooks/useApi';
import { useAction } from '@/lib/hooks/useAction';
import { useT } from '@/lib/i18n/client';

/** Today's date in India (business days are IST). */
const istDate = (offsetDays = 0) => new Date(Date.now() + 5.5 * 3600_000 + offsetDays * 86_400_000).toISOString().slice(0, 10);

/**
 * The analytics tab: one API call for the whole dashboard (the API caches it 5 minutes per
 * filter). "Refresh stats" asks for fresh numbers — super admins also re-run today's rollup.
 */
export function AnalyticsAdmin({ isSuperAdmin }: { isSuperAdmin: boolean }) {
  const { t, lang } = useT();
  const url = useUrlState();
  const days = (PERIODS as readonly number[]).includes(Number(url.get('days'))) ? Number(url.get('days')) : 30;
  const cityId = Number(url.get('cityId')) > 0 ? Number(url.get('cityId')) : undefined;
  // "fresh" belongs to the filter it was asked for; changing the filter goes back to cached numbers.
  const filterKey = `${days}:${cityId ?? ''}`;
  const [freshFor, setFreshFor] = useState<string | null>(null);
  const fresh = freshFor === filterKey;

  const params = new URLSearchParams({ from: istDate(-(days - 1)), to: istDate() });
  if (cityId) params.set('cityId', String(cityId));
  if (fresh) params.set('fresh', 'true');
  const { data, error, loading, reload } = useApi<Data>(`/admin/analytics/dashboard?${params}`);

  const refresh = useAction(async () => {
    if (isSuperAdmin) await api('/admin/analytics/rollup', { method: 'POST', body: {} });
    if (fresh) reload();
    else setFreshFor(filterKey);
  });

  if (error && !data) return <LoadError message={error} onRetry={reload} />;
  if (!data) return <DashboardSkeleton />;
  return (
    <div className="flex flex-col gap-4">
      <Filters days={days} cityId={cityId} cities={data.cities} updatedAt={data.cachedAt} pending={loading} />
      <Refreshing on={loading} />
      <div className={loading ? 'opacity-60 transition-opacity' : undefined}>
        <Dashboard data={data} ctx={{ t, lang, days }} />
      </div>
      <div className="flex items-center gap-3">
        <Button variant="secondary" disabled={refresh.pending || loading} onClick={() => refresh.run()}>{t('admin.refreshStats')}</Button>
        {refresh.error && <span className="text-sm text-red-700">{refresh.error}</span>}
      </div>
    </div>
  );
}
