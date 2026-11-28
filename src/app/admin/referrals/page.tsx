import { ReferralsAdmin } from '@/features/admin/pages/ReferralsAdmin';
import { getSession } from '@/lib/api/server';

export default async function AdminReferralsPage() {
  const session = await getSession();
  return <ReferralsAdmin isOps={!!session?.roles.some((r) => r === 'ops_admin' || r === 'super_admin')} />;
}
