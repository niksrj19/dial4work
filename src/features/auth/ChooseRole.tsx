'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Alert, Button, Chip, Field, Input, cx } from '@/components/ui';
import { api, authApi } from '@/lib/api/client';
import { ApiError } from '@/lib/api/errors';
import { useAction } from '@/lib/hooks/useAction';
import { LinkPhoneForm } from './LinkPhoneForm';
import { useT } from '@/lib/i18n/client';
import type { DictKey } from '@/lib/i18n/dictionaries';

const CHANNELS = ['friend', 'whatsapp', 'poster', 'field_agent', 'social', 'other'] as const;

/** First screen after a new login: name, role, and (optional) how they found us / referral code. */
export function ChooseRole({ initialName, next, refCode, hasPhone = true }: { initialName: string; next?: string; refCode?: string; /** false for Google sign-ins without a verified phone */ hasPhone?: boolean }) {
  const { t } = useT();
  const router = useRouter();
  const [name, setName] = useState(initialName);
  const [role, setRole] = useState<'customer' | 'worker' | null>(refCode ? 'worker' : null);
  const [code, setCode] = useState(refCode ?? '');
  const [channel, setChannel] = useState<(typeof CHANNELS)[number] | null>(null);

  const [phoneOk, setPhoneOk] = useState(hasPhone);
  const [askPhone, setAskPhone] = useState(false);

  const submit = useAction(async (phoneJustLinked?: boolean) => {
    // Workers must have a verified phone (customers call them on it). Ask for it first.
    if (role === 'worker' && !phoneOk && !phoneJustLinked) {
      setAskPhone(true);
      return;
    }
    await api('/me', { method: 'PATCH', body: { name: name.trim() } });
    await api('/me/roles', { method: 'POST', body: { role } });
    if (code.trim() || channel) {
      await api('/me/referral', { method: 'POST', body: code.trim() ? { code: code.trim() } : { channel } }).catch((err) => {
        // A wrong code should be fixed by the person; "already recorded" is fine to ignore.
        if (err instanceof ApiError && err.code !== 'ALREADY_REFERRED') throw err;
      });
    }
    await authApi('/refresh'); // new token with the chosen role
    const safeNext = next && next.startsWith('/') && !next.startsWith('//') ? next : null;
    router.replace(role === 'worker' ? '/worker/onboarding' : safeNext ?? '/');
    router.refresh();
  });

  if (askPhone) {
    return (
      <section className="flex flex-col gap-4">
        <h2 className="text-xl font-bold">{t('phone.title')}</h2>
        <p className="text-muted">{t('phone.why')}</p>
        <LinkPhoneForm
          onDone={({ merged, user }) => {
            setPhoneOk(true);
            if (merged && user.roles.length > 0) {
              // The number belonged to their older account: continue there.
              router.replace(user.roles.includes('worker') ? '/worker' : '/');
              router.refresh();
              return;
            }
            submit.run(true);
          }}
        />
        {submit.error && <Alert>{submit.error}</Alert>}
        <button type="button" className="text-sm text-brand-700 underline" onClick={() => setAskPhone(false)}>{t('common.back')}</button>
      </section>
    );
  }

  return (
    <form className="flex flex-col gap-5" onSubmit={(e) => { e.preventDefault(); submit.run(); }}>
      <Field label={t('role.name')}>
        <Input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required minLength={2} maxLength={120} />
      </Field>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 text-[15px] font-semibold">{t('role.title')}</legend>
        {(['customer', 'worker'] as const).map((r) => (
          <button
            key={r}
            type="button"
            aria-pressed={role === r}
            onClick={() => setRole(r)}
            className={cx('flex flex-col items-start gap-1 rounded-2xl border p-4 text-left', role === r ? 'border-2 border-brand-600 bg-brand-50' : 'border-line bg-white')}
          >
            <span className="text-lg font-bold">{t(`role.${r}` as DictKey)}</span>
            <span className="text-sm text-muted">{t(`role.${r}Hint` as DictKey)}</span>
          </button>
        ))}
      </fieldset>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 text-[15px] font-semibold">{t('role.howHeard')} <span className="font-normal text-muted">({t('common.optional')})</span></legend>
        <div className="flex flex-wrap gap-2">
          {CHANNELS.map((c) => (
            <Chip key={c} active={channel === c && !code} onClick={() => { setChannel(channel === c ? null : c); setCode(''); }}>
              {t(`channel.${c}` as DictKey)}
            </Chip>
          ))}
        </div>
        <Field label={t('role.referralCode')} hint={`(${t('common.optional')})`}>
          <Input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} maxLength={32} placeholder="RAMESH7K2" />
        </Field>
      </fieldset>

      {submit.error && <Alert>{submit.error}</Alert>}
      <Button type="submit" size="lg" full disabled={!role || name.trim().length < 2 || submit.pending}>
        {t('role.continue')}
      </Button>
    </form>
  );
}
