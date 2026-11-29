import Link from 'next/link';
import { AppShell } from '@/components/layout/AppShell';
import { Avatar, Card } from '@/components/ui';
import { AddPhoneCard, AddRoleButton, TypedPhoneCard, ConsentToggles, EmailRow, LanguageRow, LogoutButton } from '@/features/account/AccountActions';
import { CityCard, MyWorkCard } from '@/features/account/LocationAndWork';
import { getCategories, getStates } from '@/features/catalog/api';
import type { Consent, Me, WorkerProfile } from '@/features/types';
import { serverApi } from '@/lib/api/server';
import { getT } from '@/lib/i18n/server';

export default async function AccountPage() {
  const [{ t }, me, consents] = await Promise.all([getT(), serverApi<Me>('/me'), serverApi<Consent[]>('/me/consents')]);
  const isWorker = me.roles.includes('worker');
  const isCustomer = me.roles.includes('customer');
  const [states, categories, profile] = await Promise.all([
    isCustomer ? getStates() : Promise.resolve([]),
    isWorker ? getCategories() : Promise.resolve([]),
    isWorker ? serverApi<WorkerProfile>('/workers/me/profile').catch(() => null) : Promise.resolve(null),
  ]);
  return (
    <AppShell title={t('account.title')}>
      <div className="flex flex-col gap-4">
        <Card className="flex items-center gap-4">
          <Avatar name={me.name} src={me.photoUrl} size={56} />
          <div>
            <p className="text-lg font-bold">{me.name ?? '—'}</p>
            <p className="text-sm text-muted">{[me.phone, me.email].filter(Boolean).join(' · ')}</p>
          </div>
        </Card>
        {me.phoneVerificationRequired ? (
          <AddPhoneCard isWorker={me.roles.includes('worker')} phone={me.phoneVerified ? me.phone : null} />
        ) : (
          <TypedPhoneCard isWorker={me.roles.includes('worker')} initial={me.phone} />
        )}
        <EmailRow initial={me.email} verified={me.emailVerified} />
        {isWorker && profile && profile.skills.length > 0 && <MyWorkCard categories={categories} initial={profile.skills} />}
        {isCustomer && states.length > 0 && <CityCard states={states} current={me.cityId && me.stateId ? { stateId: me.stateId, cityId: me.cityId } : null} />}
        <LanguageRow />
        <Link href="/notifications" className="flex items-center justify-between rounded-2xl border border-line bg-white p-4 font-semibold">
          {t('account.notifications')} <span aria-hidden>→</span>
        </Link>
        <h2 className="mt-2 font-semibold">{t('account.privacy')}</h2>
        <ConsentToggles initial={consents} isWorker={me.roles.includes('worker')} />
        <AddRoleButton roles={me.roles} hasPhone={me.phoneVerified || !me.phoneVerificationRequired} />
        <LogoutButton />
      </div>
    </AppShell>
  );
}
