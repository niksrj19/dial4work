import { PaymentsAdmin } from '@/features/admin/pages/PaymentsAdmin';
import { getSession } from '@/lib/api/server';

/** Payments load in the browser, a page at a time. Analysts can look; ops/super admin can act. */
export default async function AdminPaymentsPage() {
  const session = await getSession();
  const canAct = !!session?.roles.some((r) => r === 'ops_admin' || r === 'super_admin');
  return <PaymentsAdmin canAct={canAct} />;
}
