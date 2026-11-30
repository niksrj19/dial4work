import { AppShell } from '@/components/layout/AppShell';
import { PlanClient } from '@/features/worker/PlanClient';
import { getSession } from '@/lib/api/server';
import { getT } from '@/lib/i18n/server';

/** Worker plan & payments: frame at once, everything personal loads in the browser. */
export default async function WorkerPlanPage() {
  const [{ t }, session] = await Promise.all([getT(), getSession()]);
  return (
    <AppShell title={t('plan.title')} back="/worker">
      <PlanClient userId={session!.userId} />
    </AppShell>
  );
}
