import { AppShell } from '@/components/layout/AppShell';
import { PlanClient } from '@/features/worker/PlanClient';
import { getSession } from '@/lib/api/server';
import { getT } from '@/lib/i18n/server';

/**
 * Worker plan & payments, rendered in the browser. The server sends only the page frame (it reads
 * cookies for language and who is logged in, and calls no API); free leads, plans and payment
 * history load in the browser through React Query, cached for 3 minutes.
 */
export default async function WorkerPlanPage() {
  const [{ t }, session] = await Promise.all([getT(), getSession()]);
  return (
    <AppShell title={t('plan.title')} back="/worker">
      <PlanClient userId={session!.userId} />
    </AppShell>
  );
}
