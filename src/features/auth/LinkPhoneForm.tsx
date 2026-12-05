'use client';

import { useEffect, useState } from 'react';
import { Alert, Button, Field, Input } from '@/components/ui';
import { api, authApi } from '@/lib/api/client';
import type { Role } from '@/lib/auth/roles';
import { useAction } from '@/lib/hooks/useAction';
import { useT } from '@/lib/i18n/client';

export interface LinkPhoneResult {
  merged: boolean;
  user: { id: string; phone: string; roles: Role[] };
}

/**
 * One-time WhatsApp verification of the signed-in person's mobile number.
 * Phone → OTP → verified. `merged` = the number belonged to an older account and the person is
 * now signed in to that account (the server already switched the session cookies).
 */
export function LinkPhoneForm({ onDone }: { onDone: (result: LinkPhoneResult) => void }) {
  const { t } = useT();
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState<{ resendInSec: number; devCode?: string } | null>(null);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [cooldown]);

  const send = useAction(async () => {
    const res = await api<{ resendInSec: number; devCode?: string }>('/auth/link/phone/send', { method: 'POST', body: { phone } });
    setSent(res);
    setCooldown(res.resendInSec);
  });
  const verify = useAction(async () => {
    onDone(await authApi<LinkPhoneResult>('/link-phone/verify', { phone, code }));
  });

  return (
    <div className="flex flex-col gap-4">
      {!sent ? (
        <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); send.run(); }}>
          <Field label={t('login.phone')}>
            <div className="flex h-14 items-center gap-3 rounded-xl border border-slate-300 bg-white px-4 focus-within:border-brand-600">
              <span className="font-semibold text-muted">+91</span>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                inputMode="numeric"
                autoComplete="tel-national"
                placeholder="98290 41234"
                className="h-full flex-1 bg-transparent text-lg tracking-wider outline-none"
                aria-label={t('login.phone')}
              />
            </div>
          </Field>
          {send.error && <Alert>{send.error}</Alert>}
          <Button type="submit" size="lg" full disabled={phone.length !== 10 || send.pending}>{t('login.sendOtp')}</Button>
        </form>
      ) : (
        <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); verify.run(); }}>
          <p className="text-sm text-muted">{t('login.otpSent', { phone })}</p>
          {sent.devCode && <Alert tone="info">{t('login.devCode', { code: sent.devCode })}</Alert>}
          <Field label={t('login.enterOtp')}>
            <Input value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" autoComplete="one-time-code" className="text-center text-2xl tracking-[0.5em]" />
          </Field>
          {verify.error && <Alert>{verify.error}</Alert>}
          <Button type="submit" size="lg" full disabled={code.length !== 6 || verify.pending}>{t('login.verify')}</Button>
          <div className="flex justify-between text-sm">
            <button type="button" className="text-brand-700 underline" onClick={() => { setSent(null); setCode(''); }}>{t('login.changeNumber')}</button>
            {cooldown > 0 ? <span className="text-muted">{t('login.resendIn', { s: cooldown })}</span> : <button type="button" className="text-brand-700 underline" onClick={() => send.run()}>{t('login.resend')}</button>}
          </div>
        </form>
      )}
    </div>
  );
}
