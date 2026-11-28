import { AnalyticsAdmin } from '@/features/admin/pages/AnalyticsAdmin';
import { getSession } from '@/lib/api/server';

/** Loads in the browser with one API call; the server only reads who you are. */
export default async function AdminAnalyticsPage() {
  const session = await getSession();
  return <AnalyticsAdmin isSuperAdmin={!!session?.roles.includes('super_admin')} />;
}
