import { AppShell } from '@/components/layout/AppShell';
import { EmptyState } from '@/components/ui';
import { NotificationItem } from '@/features/account/NotificationItem';
import type { Notification, Page } from '@/features/types';
import { serverApi } from '@/lib/api/server';
import { getT } from '@/lib/i18n/server';

export default async function NotificationsPage() {
  const [{ t }, list] = await Promise.all([getT(), serverApi<Page<Notification>>('/me/notifications?limit=50')]);
  return (
    <AppShell title={t('notif.title')} back={true}>
      {list.items.length === 0 ? (
        <EmptyState title={t('notif.empty')} />
      ) : (
        <ul className="flex flex-col gap-3">{list.items.map((n) => <li key={n.id}><NotificationItem n={n} /></li>)}</ul>
      )}
    </AppShell>
  );
}
