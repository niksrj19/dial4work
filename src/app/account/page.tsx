import { AppShell } from '@/components/layout/AppShell';
import { AccountClient } from '@/features/account/AccountClient';
import { cookies } from 'next/headers';
import { MODE_COOKIE } from '@/features/mode/mode';
import { getSession } from '@/lib/api/server';
import { getT } from '@/lib/i18n/server';

/** The frame renders at once (cookie reads only); the content loads in the browser, cached 30 min. */
export default async function AccountPage() {
  const [{ t }, session, jar] = await Promise.all([getT(), getSession(), cookies()]);
  return (
    <AppShell title={t('account.title')}>
      <AccountClient userId={session?.userId ?? ''} roles={session?.roles ?? []} mode={jar.get(MODE_COOKIE)?.value === 'customer' ? 'customer' : 'worker'} />
    </AppShell>
  );
}
