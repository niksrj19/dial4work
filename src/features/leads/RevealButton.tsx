'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Alert, Button, ButtonLink } from '@/components/ui';
import { PhoneIcon } from '@/components/ui/icons';
import { Sheet } from '@/components/ui/Sheet';
import { api, authApi } from '@/lib/api/client';
import { ApiError } from '@/lib/api/errors';
import type { Role } from '@/lib/auth/roles';
import { useAction } from '@/lib/hooks/useAction';
import { useT } from '@/lib/i18n/client';
import { LinkPhoneForm } from '../auth/LinkPhoneForm';

interface RevealResult {
  leadId: string;
  phone: string;
  workerName: string | null;
}

/**
 * "Show number". Logged out → login (and come back). Logged in without the customer role →
 * the role is added on the fly. First time ever → verify your own mobile once (WhatsApp OTP).
 * Then the number is shown with Call / WhatsApp buttons.
 */
export function RevealButton({ workerId, workerName, skillId, areaId, roles, returnTo }: { workerId: string; workerName: string; skillId: number; areaId?: number; roles: Role[] | null; returnTo: string }) {
  const { t } = useT();
  const router = useRouter();
  const [result, setResult] = useState<RevealResult | null>(null);
  const [verify, setVerify] = useState(false);

  const reveal = useAction(async () => {
    if (roles && !roles.includes('customer')) {
      await api('/me/roles', { method: 'POST', body: { role: 'customer' } });
      await authApi('/refresh');
    }
    try {
      setResult(await api<RevealResult>(`/workers/${workerId}/reveal`, { method: 'POST', body: { skillId, areaId } }));
    } catch (err) {
      if (err instanceof ApiError && err.code === 'PHONE_NOT_VERIFIED') {
        setVerify(true); // one-time step, then we show the number
        return;
      }
      throw err instanceof ApiError ? err : new ApiError(500, 'INTERNAL', t('common.retry'));
    }
  });

  const track = (name: 'call_tapped' | 'whatsapp_tapped') =>
    void api('/events', { method: 'POST', body: { events: [{ name, workerId, skillId }] } }).catch(() => undefined);

  if (!roles) {
    return (
      <ButtonLink href={`/login?next=${encodeURIComponent(returnTo)}`} size="lg" full>
        {t('worker.loginToContact')}
      </ButtonLink>
    );
  }

  const digits = result?.phone.replace(/\D/g, '') ?? '';
  return (
    <>
      {reveal.error && <Alert>{reveal.error}</Alert>}
      <Button size="lg" full disabled={reveal.pending} onClick={() => reveal.run()}>
        <PhoneIcon /> {t('worker.showNumber')}
      </Button>
      <Sheet open={verify} onClose={() => setVerify(false)} title={t('phone.title')}>
        <p className="text-sm text-muted">{t('phone.whyReveal')}</p>
        <LinkPhoneForm
          onDone={({ merged }) => {
            setVerify(false);
            if (merged) router.refresh();
            void reveal.run();
          }}
        />
      </Sheet>
      <Sheet open={!!result} onClose={() => setResult(null)} title={t('worker.numberOf', { name: workerName })}>
        <p className="text-center text-sm text-muted">{t('worker.numberOf', { name: workerName })}</p>
        <p className="text-center text-3xl font-bold tracking-wide">{result?.phone.replace(/^\+91/, '+91 ')}</p>
        <div className="grid grid-cols-2 gap-3">
          <a href={`tel:${result?.phone}`} onClick={() => track('call_tapped')} className="flex h-14 items-center justify-center gap-2 rounded-xl bg-brand-600 text-[17px] font-bold text-white">
            <PhoneIcon /> {t('worker.call')}
          </a>
          <a href={`https://wa.me/${digits}`} target="_blank" rel="noopener noreferrer" onClick={() => track('whatsapp_tapped')} className="flex h-14 items-center justify-center rounded-xl bg-green-700 text-[17px] font-bold text-white">
            {t('worker.whatsapp')}
          </a>
        </div>
        <p className="text-center text-sm text-muted">{t('worker.askTomorrow')}</p>
      </Sheet>
    </>
  );
}
