import { AppShell } from '@/components/layout/AppShell';
import { ButtonLink, EmptyState } from '@/components/ui';
import { ContactItem } from '@/features/leads/ContactItem';
import type { CustomerLead, Page } from '@/features/types';
import { serverApi } from '@/lib/api/server';
import { getT } from '@/lib/i18n/server';

/** Customer only (see lib/rbac.ts). Personal data → no-store. */
export default async function ContactsPage() {
  const [{ t }, leads] = await Promise.all([getT(), serverApi<Page<CustomerLead>>('/leads/mine?limit=50')]);
  return (
    <AppShell title={t('contacts.title')}>
      {leads.items.length === 0 ? (
        <EmptyState title={t('contacts.empty')} action={<ButtonLink href="/">{t('nav.home')}</ButtonLink>} />
      ) : (
        <ul className="flex flex-col gap-3">
          {leads.items.map((l) => (
            <li key={l.id}><ContactItem lead={l} /></li>
          ))}
        </ul>
      )}
    </AppShell>
  );
}
