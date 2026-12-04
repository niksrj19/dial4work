import { AppShell } from '@/components/layout/AppShell';
import { ContactsClient } from '@/features/leads/ContactsClient';
import { getSession } from '@/lib/api/server';
import { getT } from '@/lib/i18n/server';

/** Customer only (see lib/rbac.ts). The server sends the frame only; the list loads in the browser, cached 5 minutes. */
export default async function ContactsPage() {
  const [{ t }, session] = await Promise.all([getT(), getSession()]);
  return (
    <AppShell title={t('contacts.title')}>
      <ContactsClient userId={session!.userId} />
    </AppShell>
  );
}
