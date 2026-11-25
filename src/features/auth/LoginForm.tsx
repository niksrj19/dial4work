'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Alert, Button, Field, Input } from '@/components/ui';
import { CheckIcon } from '@/components/ui/icons';
import { authApi } from '@/lib/api/client';
import { useAction } from '@/lib/hooks/useAction';
import { useT } from '@/lib/i18n/client';

interface SendResult {
  resendInSec: number;
  devCode?: string;
}

/** Two steps: phone → 6-digit OTP from WhatsApp. Cookies are set by /api/auth/otp/verify. */
export function LoginForm({ next }: { next?: string }) {
  const { t } = useT();
  const router = useRouter();
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState<SendResult | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const codeRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [cooldown]);

  const send = useAction(async () => {
    const res = await authApi<SendResult>('/otp/send', { phone });
    setSent(res);
    setCooldown(res.resendInSec);
    setTimeout(() => codeRef.current?.focus(), 50);
  });

  const verify = useAction(async () => {
    const res = await authApi<{ redirectTo: string }>('/otp/verify', { phone, code });
    const safeNext = next && next.startsWith('/') && !next.startsWith('//') ? next : null;
    // A brand-new account must pick a role first; otherwise honour ?next=.
    router.replace(res.redirectTo === '/onboarding/role' ? `/onboarding/role${safeNext ? `?next=${encodeURIComponent(safeNext)}` : ''}` : safeNext ?? res.redirectTo);
    router.refresh();
  });

  if (!sent) {
    return (
      <form className="flex flex-col gap-5" onSubmit={(e) => { e.preventDefault(); send.run(); }}>
        <Field label={t('login.phone')}>
          <div className="flex h-14 items-center gap-3 rounded-xl border border-stone-300 bg-white px-4 focus-within:border-brand-600">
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
        <Button type="submit" size="lg" full disabled={phone.length !== 10 || send.pending}>
          {t('login.sendOtp')}
        </Button>
      </form>
    );
  }

  return (
    <form className="flex flex-col gap-5" onSubmit={(e) => { e.preventDefault(); verify.run(); }}>
      <Alert tone="success">
        <span className="flex items-center gap-2"><CheckIcon /> {t('login.otpSent', { phone })}</span>
      </Alert>
      {sent.devCode && <Alert tone="info">{t('login.devCode', { code: sent.devCode })}</Alert>}
      <Field label={t('login.enterOtp')}>
        <Input
          ref={codeRef}
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
          inputMode="numeric"
          autoComplete="one-time-code"
          className="h-14 text-center text-2xl tracking-[0.5em]"
          aria-label={t('login.enterOtp')}
        />
      </Field>
      {verify.error && <Alert>{verify.error}</Alert>}
      <Button type="submit" size="lg" full disabled={code.length !== 6 || verify.pending}>
        {t('login.verify')}
      </Button>
      <div className="flex items-center justify-between text-sm">
        <button type="button" className="font-semibold text-brand-700" onClick={() => { setSent(null); setCode(''); }}>
          {t('login.changeNumber')}
        </button>
        {cooldown > 0 ? (
          <span className="text-muted">{t('login.resendIn', { s: cooldown })}</span>
        ) : (
          <button type="button" className="font-semibold text-brand-700" onClick={() => send.run()}>{t('login.resend')}</button>
        )}
      </div>
    </form>
  );
}
