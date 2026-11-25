import { ActionButton } from '@/features/admin/AdminButtons';
import { getDashboard } from '@/features/admin/analytics/api';
import { Dashboard } from '@/features/admin/analytics/Dashboard';
import { Filters } from '@/features/admin/analytics/Filters';
import { PERIODS } from '@/features/admin/analytics/periods';
import { getSession } from '@/lib/api/server';
import { getT } from '@/lib/i18n/server';

/** Today's date in India (business days are IST). */
const istDate = (offsetDays = 0) => new Date(Date.now() + 5.5 * 3600_000 + offsetDays * 86_400_000).toISOString().slice(0, 10);

export default async function AdminAnalyticsPage({ searchParams }: { searchParams: Promise<{ days?: string; cityId?: string }> }) {
  const sp = await searchParams;
  const days = (PERIODS as readonly number[]).includes(Number(sp.days)) ? Number(sp.days) : 30;
  const cityId = Number(sp.cityId) > 0 ? Number(sp.cityId) : undefined;
  const [{ t, lang }, session, data] = await Promise.all([getT(), getSession(), getDashboard({ from: istDate(-(days - 1)), to: istDate(), cityId })]);

  return (
    <div className="flex flex-col gap-4">
      <Filters days={days} cityId={cityId} cities={data.cities} updatedAt={data.summary.updatedAt} />
      <Dashboard data={data} ctx={{ t, lang, days }} />
      {session?.roles.includes('super_admin') && (
        <div>
          <ActionButton path="/admin/analytics/rollup" body={{}} label={t('admin.refreshStats')} />
        </div>
      )}
    </div>
  );
}
