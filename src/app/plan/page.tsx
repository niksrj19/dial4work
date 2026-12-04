import { AppShell } from '@/components/layout/AppShell';
import { PlanClient } from '@/features/worker/PlanClient';
import { getSession } from '@/lib/api/server';
import { getT } from '@/lib/i18n/server';

/**
 * My plan (workers only — lib/rbac.ts). Rendered in the browser: the server sends only the frame
 * (reads the language and login cookies, calls no API), the page shows a skeleton, then loads free
 * leads, plans and payment history fresh on every visit (no cache).
 */
export default async function PlanPage() {
  const [{ t }, session] = await Promise.all([getT(), getSession()]);
  return (
    <AppShell title={t('plan.title')} back="/worker">
      <PlanClient userId={session!.userId} />
    </AppShell>
  );
}
