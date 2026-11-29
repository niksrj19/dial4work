'use client';

import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Alert, Button, Card } from '@/components/ui';
import { api, authApi } from '@/lib/api/client';
import type { Role } from '@/lib/auth/roles';
import { useAction } from '@/lib/hooks/useAction';
import { useRefreshMine } from '@/lib/query/mine';
import { useSwitchLang, useT } from '@/lib/i18n/client';
import type { DictKey } from '@/lib/i18n/dictionaries';
import { LinkPhoneForm } from '../auth/LinkPhoneForm';
import type { Consent } from '../types';

export function ConsentToggles({ initial, isWorker }: { initial: Consent[]; isWorker: boolean }) {
  const { t } = useT();
  const [consents, setConsents] = useState(initial);
  // Only the switches that do something today: workers choose whether customers see their number
  // and photo. "Usage data" and "offers by email" are hidden until the app actually uses them.
  const shown = isWorker ? consents.filter((c) => c.purpose === 'show_phone' || c.purpose === 'show_photo') : [];
  const save = useAction(async (purpose: Consent['purpose'], granted: boolean) => {
    setConsents(await api<Consent[]>('/me/consents', { method: 'PUT', body: { consents: [{ purpose, granted }] } }));
  });
  if (shown.length === 0) return null;
  return (
    <Card className="flex flex-col divide-y divide-line p-0">
      {shown.map((c) => (
        <label key={c.purpose} className="flex min-h-14 items-center justify-between gap-3 px-4">
          <span className="text-[15px]">{t(`account.consent.${c.purpose}` as DictKey)}</span>
          <input type="checkbox" role="switch" checked={c.granted} disabled={save.pending} onChange={(e) => save.run(c.purpose, e.target.checked)} className="h-6 w-6 accent-brand-600" />
        </label>
      ))}
      {save.error && <div className="p-3"><Alert>{save.error}</Alert></div>}
    </Card>
  );
}

export function LanguageRow() {
  const { t } = useT();
  const switchLang = useSwitchLang();
  return (
    <Card className="flex items-center justify-between">
      <span className="font-semibold">{t('account.language')}</span>
      <Button variant="secondary" onClick={switchLang}>{t('lang.switch')}</Button>
    </Card>
  );
}

/** Lets a customer also become a worker (or the other way round) without a new account. */
export function AddRoleButton({ roles, hasPhone = true }: { roles: Role[]; hasPhone?: boolean }) {
  const { t } = useT();
  const router = useRouter();
  const refresh = useRefreshMine();
  const role: 'worker' | 'customer' | null = !roles.includes('worker') ? 'worker' : !roles.includes('customer') ? 'customer' : null;
  const add = useAction(async () => {
    await api('/me/roles', { method: 'POST', body: { role } });
    await authApi('/refresh');
    router.push(role === 'worker' ? '/worker/onboarding' : '/');
    refresh();
  });
  if (!role) return null;
  if (role === 'worker' && !hasPhone) return null; // the "add your mobile number" card above comes first
  return (
    <>
      <Button variant="secondary" full disabled={add.pending} onClick={() => add.run()}>
        {role === 'worker' ? t('account.becomeWorker') : t('account.becomeCustomer')}
      </Button>
      {add.error && <Alert>{add.error}</Alert>}
    </>
  );
}

function LogoutIcon() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <path d="M16 17l5-5-5-5" />
      <path d="M21 12H9" />
    </svg>
  );
}

export function LogoutButton() {
  const { t } = useT();
  const router = useRouter();
  const queryClient = useQueryClient();
  const logout = useAction(async () => {
    await authApi('/logout');
    queryClient.clear(); // nothing personal stays in this tab's memory
    router.replace('/');
    router.refresh();
  });
  return (
    <Button variant="secondary" full size="lg" disabled={logout.pending} onClick={() => logout.run()} className="border-red-300 text-red-700 hover:bg-red-50">
      <LogoutIcon />
      {t('common.logout')}
    </Button>
  );
}

/**
 * Email for rating requests and new-rating alerts. A Google account's email is fixed (it is how
 * the person signs in), so it is only shown; other accounts can add, change or remove one.
 */
export function EmailRow({ initial, verified }: { initial: string | null; verified?: boolean }) {
  if (verified && initial) return <GoogleEmailCard email={initial} />;
  return <EditableEmailRow initial={initial} />;
}

function GoogleEmailCard({ email }: { email: string }) {
  const { t } = useT();
  return (
    <Card className="flex flex-col gap-1">
      <span className="text-[15px] font-semibold">{t('email.googleLabel')}</span>
      <span className="break-all">{email}</span>
      <span className="text-sm text-muted">✔ {t('email.fromGoogle')}</span>
    </Card>
  );
}

function EditableEmailRow({ initial }: { initial: string | null }) {
  const { t } = useT();
  const refresh = useRefreshMine();
  const [email, setEmail] = useState(initial ?? '');
  const [saved, setSaved] = useState<string | null>(null);
  const save = useAction(async (value: string) => {
    await api('/me', { method: 'PATCH', body: { email: value } });
    setSaved(value ? t('email.saved') : t('email.removed'));
    refresh();
  });
  return (
    <Card>
      <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); save.run(email.trim()); }}>
        <label className="flex flex-col gap-1.5">
          <span className="text-[15px] font-semibold">{t('email.label')}</span>
          <span className="text-sm text-muted">{t('email.hint')}</span>
          <input
            type="email"
            value={email}
            onChange={(e) => { setEmail(e.target.value); setSaved(null); }}
            autoComplete="email"
            inputMode="email"
            placeholder="name@gmail.com"
            className="h-12 w-full rounded-xl border border-stone-300 bg-white px-4 text-base outline-none focus:border-brand-600"
          />
        </label>
        {save.error && <Alert>{save.error}</Alert>}
        {saved && <Alert tone="success">{saved}</Alert>}
        <div className="flex gap-2">
          <Button type="submit" disabled={save.pending || email.trim() === (initial ?? '')}>{t('common.save')}</Button>
          {initial && (
            <Button type="button" variant="ghost" disabled={save.pending} onClick={() => { setEmail(''); save.run(''); }}>
              {t('email.remove')}
            </Button>
          )}
        </div>
      </form>
    </Card>
  );
}

/** National 10 digits of a +91 number, for the input box. */
const national = (phone: string | null | undefined) => (phone ?? '').replace(/^\+91/, '');

/**
 * Mobile number while phone verification is switched off: typed in and saved, no OTP.
 * (When verification is turned on, AddPhoneCard below takes over.)
 */
export function TypedPhoneCard({ isWorker, initial }: { isWorker: boolean; initial: string | null }) {
  const { t } = useT();
  const refresh = useRefreshMine();
  const [phone, setPhone] = useState(national(initial));
  const [saved, setSaved] = useState(false);
  const save = useAction(async () => {
    await api('/me', { method: 'PATCH', body: { phone } });
    setSaved(true);
    refresh();
  });
  return (
    <Card>
      <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); save.run(); }}>
        <label className="flex flex-col gap-1.5">
          <span className="text-[15px] font-semibold">{t('login.phone')}</span>
          <span className="text-sm text-muted">{isWorker ? t('phone.typedWhyWorker') : t('phone.typedWhyCustomer')}</span>
          <PhoneInput value={phone} onChange={(v) => { setPhone(v); setSaved(false); }} />
        </label>
        {save.error && <Alert>{save.error}</Alert>}
        {saved && <Alert tone="success">{t('phone.saved')}</Alert>}
        <div>
          <Button type="submit" disabled={save.pending || phone.length !== 10 || phone === national(initial)}>{t('common.save')}</Button>
        </div>
      </form>
    </Card>
  );
}

/** +91 box with a 10-digit field. */
export function PhoneInput({ value, onChange }: { value: string; onChange: (digits: string) => void }) {
  const { t } = useT();
  return (
    <div className="flex h-14 items-center gap-3 rounded-xl border border-stone-300 bg-white px-4 focus-within:border-brand-600">
      <span className="font-semibold text-muted">+91</span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 10))}
        inputMode="numeric"
        autoComplete="tel-national"
        placeholder="98290 41234"
        className="h-full flex-1 bg-transparent text-lg tracking-wider outline-none"
        aria-label={t('login.phone')}
      />
    </div>
  );
}

/**
 * Mobile number card: verify it once (Google sign-in accounts), or change it later.
 * A verified number is never asked again until the person changes it.
 */
export function AddPhoneCard({ isWorker, phone }: { isWorker: boolean; phone?: string | null }) {
  const { t } = useT();
  const refresh = useRefreshMine();
  const [done, setDone] = useState(false);
  const [changing, setChanging] = useState(false);
  if (done) return <Alert tone="success">{t('phone.done')}</Alert>;
  if (phone && !changing) {
    return (
      <Card className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[15px] font-semibold">{t('login.phone')}</p>
          <p className="text-sm text-muted">{phone} · ✔ {t('phone.verified')}</p>
        </div>
        <Button variant="secondary" onClick={() => setChanging(true)}>{t('phone.change')}</Button>
      </Card>
    );
  }
  return (
    <Card className="flex flex-col gap-3">
      <h2 className="font-semibold">{changing ? t('phone.changeTitle') : t('phone.title')}</h2>
      <p className="text-sm text-muted">{isWorker ? t('phone.why') : t('phone.whyCustomer')}</p>
      <LinkPhoneForm onDone={() => { setDone(true); refresh(); }} />
      <p className="text-xs text-muted">{t('phone.once')}</p>
    </Card>
  );
}
