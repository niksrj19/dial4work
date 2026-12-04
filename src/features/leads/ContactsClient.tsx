'use client';

import { ButtonLink, EmptyState, Spinner } from '@/components/ui';
import { QueryError } from '@/components/ui/QueryError';
import { useT } from '@/lib/i18n/client';
import { LIST_CACHE_MS, useMine } from '@/lib/query/mine';
import type { CustomerLead, Page } from '../types';
import { ContactItem } from './ContactItem';

/** The customer's contacted workers, loaded in the browser through React Query (5 minutes). */
export function ContactsClient({ userId }: { userId: string }) {
  const { t } = useT();
  const leads = useMine<Page<CustomerLead>>(userId, '/leads/mine?limit=50', { staleTime: LIST_CACHE_MS });

  if (leads.isError) return <QueryError error={leads.error} retry={() => void leads.refetch()} />;
  if (!leads.data) {
    return (
      <div className="flex justify-center py-12">
        <Spinner />
      </div>
    );
  }
  if (leads.data.items.length === 0) return <EmptyState title={t('contacts.empty')} action={<ButtonLink href="/">{t('nav.home')}</ButtonLink>} />;
  return (
    <ul className="flex flex-col gap-3">
      {leads.data.items.map((l) => (
        <li key={l.id}><ContactItem lead={l} /></li>
      ))}
    </ul>
  );
}
