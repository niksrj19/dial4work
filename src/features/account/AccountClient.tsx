'use client';

import Link from 'next/link';
import { Avatar, Card } from '@/components/ui';
import { useT } from '@/lib/i18n/client';
import { useMine, usePublic } from '@/lib/query/mine';
import type { Role } from '@/lib/auth/roles';
import type { Category, Consent, Me, Place, WorkerProfile } from '../types';
import { AddPhoneCard, AddRoleButton, ConsentToggles, EmailRow, LanguageRow, LogoutButton, TypedPhoneCard } from './AccountActions';
import { CityCard, MyWorkCard } from './LocationAndWork';
import { ModeSwitch } from '../mode/ModeSwitch';
import type { Mode } from '../mode/mode';

/** Grey blocks in the shape of the account cards. */
function AccountSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true" aria-label="Loading">
      <Card className="flex animate-pulse items-center gap-4">
        <span className="h-14 w-14 rounded-full bg-stone-200" />
        <span className="flex flex-1 flex-col gap-2"><span className="h-4 w-1/2 rounded bg-stone-200" /><span className="h-3 w-2/3 rounded bg-stone-100" /></span>
      </Card>
      {[120, 90, 140, 70].map((h, i) => (
        <Card key={i} className="animate-pulse" style={{ height: h }}><span className="block h-4 w-1/3 rounded bg-stone-200" /></Card>
      ))}
    </div>
  );
}

const CardSkeleton = () => <Card className="h-28 animate-pulse"><span className="block h-4 w-1/3 rounded bg-stone-200" /></Card>;

/**
 * Account, loaded in the browser through the 30-minute cache: the first visit shows placeholders
 * while it loads; coming back shows it instantly. Saving anything refreshes the cached copy.
 */
export function AccountClient({ userId, roles, mode }: { userId: string; roles: Role[]; mode: Mode }) {
  const { t } = useT();
  const isWorker = roles.includes('worker');
  const isCustomer = roles.includes('customer');
  const me = useMine<Me>(userId, '/me');
  const consents = useMine<Consent[]>(userId, '/me/consents');
  const profile = useMine<WorkerProfile>(userId, '/workers/me/profile', { enabled: isWorker });
  const states = usePublic<Place[]>('/locations/states', { enabled: isCustomer });
  const categories = usePublic<Category[]>('/categories', { enabled: isWorker });

  if (me.isError || consents.isError) {
    return <Card><p className="mb-3">{(me.error ?? consents.error)?.message}</p><button className="font-semibold text-brand-700 underline" onClick={() => { void me.refetch(); void consents.refetch(); }}>{t('common.retry')}</button></Card>;
  }
  if (!me.data || !consents.data) return <AccountSkeleton />;
  const m = me.data;

  return (
    <div className="flex flex-col gap-4">
      {isWorker && <ModeSwitch roles={roles} current={mode} />}
      <Card className="flex items-center gap-4">
        <Avatar name={m.name} src={m.photoUrl} size={56} />
        <div>
          <p className="text-lg font-bold">{m.name ?? '—'}</p>
          <p className="text-sm text-muted">{[m.phone, m.email].filter(Boolean).join(' · ')}</p>
        </div>
      </Card>
      {m.phoneVerificationRequired ? (
        <AddPhoneCard isWorker={isWorker} phone={m.phoneVerified ? m.phone : null} />
      ) : (
        <TypedPhoneCard isWorker={isWorker} initial={m.phone} />
      )}
      <EmailRow initial={m.email} verified={m.emailVerified} />

      {isWorker && (!profile.data || !categories.data ? <CardSkeleton /> : profile.data.skills.length > 0 && <MyWorkCard categories={categories.data} initial={profile.data.skills} />)}
      {isCustomer && (!states.data ? <CardSkeleton /> : states.data.length > 0 && <CityCard states={states.data} current={m.cityId && m.stateId ? { stateId: m.stateId, cityId: m.cityId } : null} />)}

      <LanguageRow />
      <Link href="/notifications" className="flex items-center justify-between rounded-2xl border border-line bg-white p-4 font-semibold">
        {t('account.notifications')} <span aria-hidden>→</span>
      </Link>
      <h2 className="mt-2 font-semibold">{t('account.privacy')}</h2>
      <ConsentToggles initial={consents.data} isWorker={isWorker} />
      <AddRoleButton roles={m.roles} hasPhone={m.phoneVerified || !m.phoneVerificationRequired} />
      <LogoutButton />
    </div>
  );
}
