import { AppShell } from '@/components/layout/AppShell';
import { MyReviewsClient } from '@/features/worker/MyReviewsClient';
import { getSession } from '@/lib/api/server';
import { getT } from '@/lib/i18n/server';

/** Worker "Profile" tab: frame at once, reviews load in the browser (cached 30 min). */
export default async function WorkerReviewsPage() {
  const [{ t }, session] = await Promise.all([getT(), getSession()]);
  return (
    <AppShell title={t('reviews.title')}>
      <MyReviewsClient userId={session!.userId} />
    </AppShell>
  );
}
