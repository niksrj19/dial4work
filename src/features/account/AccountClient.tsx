'use client';

import Link from 'next/link';
import { Avatar, Card } from '@/components/ui';
import { useT } from '@/lib/i18n/client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api/client';
import { mineKey } from '@/lib/query/mine';
import { isStaff, type Role } from '@/lib/auth/roles';
import type { Category, Consent, Me, Place, WorkerProfile } from '../types';
import { LegalLinks } from '../legal/LegalLinks';
import { DeleteAccountButton } from './DeleteAccount';
import { AddPhoneCard, AddRoleButton, ConsentToggles, EmailRow, LanguageRow, LogoutButton, TypedPhoneCard } from './AccountActions';
import { CityCard, MyWorkCard } from './LocationAndWork';
import { ModeSwitch } from '../mode/ModeSwitch';
import type { Mode } from '../mode/mode';

/** Grey blocks in the shape of the account cards. */
function AccountSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true" aria-label="Loading">
      <Card className="flex animate-pulse items-center gap-4">
        <span className="h-14 w-14 rounded-full bg-slate-200" />
        <span className="flex flex-1 flex-col gap-2"><span className="h-4 w-1/2 rounded bg-slate-200" /><span className="h-3 w-2/3 rounded bg-slate-100" /></span>
      </Card>
      {[120, 90, 140, 70].map((h, i) => (
        <Card key={i} className="animate-pulse" style={{ height: h }}><span className="block h-4 w-1/3 rounded bg-slate-200" /></Card>
      ))}
    </div>
  );
}

interface AccountData {
  me: Me;
  consents: Consent[];
  workerProfile: WorkerProfile | null;
  categories: Category[] | null;
  states: Place[] | null;
  cities: Place[] | null;
}

/**
 * Account, loaded in the browser with one API call through the 30-minute cache: the first visit
 * shows placeholders while it loads; coming back shows it instantly. Saving anything refreshes it.
 */
export function AccountClient({ userId, roles, mode }: { userId: string; roles: Role[]; mode: Mode }) {
  const { t } = useT();
  const isWorker = roles.includes('worker');
  const isCustomer = roles.includes('customer');
  // One request for the whole screen (was six). Cached 30 minutes; saving anything refreshes it.
  // What comes back is shared with the rest of the app (other screens, the city picker's list)
  // before the screen draws, so nothing is fetched twice.
  const client = useQueryClient();
  const account = useQuery({
    queryKey: mineKey(userId, '/me/account'),
    queryFn: async ({ signal }) => {
      const a = await api<AccountData>('/me/account', { signal });
      client.setQueryData(mineKey(userId, '/me'), a.me);
      client.setQueryData(mineKey(userId, '/me/consents'), a.consents);
      if (a.workerProfile) client.setQueryData(mineKey(userId, '/workers/me/profile'), a.workerProfile);
      const seed = (path: string, data: unknown) => {
        if (data && !client.getQueryData(['public', path])) client.setQueryData(['public', path], data);
      };
      seed('/categories', a.categories);
      seed('/locations/states', a.states);
      if (a.me.stateId) seed(`/locations/states/${a.me.stateId}/cities`, a.cities);
      return a;
    },
  });

  if (account.isError) {
    return <Card><p className="mb-3">{account.error.message}</p><button className="font-semibold text-brand-700 underline" onClick={() => void account.refetch()}>{t('common.retry')}</button></Card>;
  }
  if (!account.data) return <AccountSkeleton />;
  const { me: m, consents, workerProfile, categories, states } = account.data;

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

      {isWorker && workerProfile && categories && workerProfile.skills.length > 0 && <MyWorkCard categories={categories} initial={workerProfile.skills} />}
      {isCustomer && states && states.length > 0 && <CityCard states={states} current={m.cityId && m.stateId ? { stateId: m.stateId, cityId: m.cityId } : null} />}

      <LanguageRow />
      <Link href="/notifications" className="flex items-center justify-between rounded-2xl border border-line bg-white p-4 font-semibold">
        {t('account.notifications')} <span aria-hidden>→</span>
      </Link>
      <h2 className="mt-2 font-semibold">{t('account.privacy')}</h2>
      <ConsentToggles initial={consents} isWorker={isWorker} />
      <AddRoleButton roles={m.roles} hasPhone={m.phoneVerified || !m.phoneVerificationRequired} />
      <LogoutButton />
      {!isStaff(roles) && <DeleteAccountButton />}
      <LegalLinks labels={{ privacy: t('legal.privacy'), terms: t('legal.terms'), deleteAccount: t('legal.deleteAccount') }} />
    </div>
  );
}
