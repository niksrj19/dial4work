'use client';

import { useState } from 'react';
import { cx } from '@/components/ui';
import { api } from '@/lib/api/client';
import { useT } from '@/lib/i18n/client';

/** The big "मैं उपलब्ध हूँ" switch. Optimistic: flips instantly, rolls back if the API fails. */
export function AvailabilityToggle({ initial }: { initial: boolean }) {
  const { t } = useT();
  const [on, setOn] = useState(initial);
  const [busy, setBusy] = useState(false);

  const toggle = async () => {
    const next = !on;
    setOn(next);
    setBusy(true);
    try {
      await api('/workers/me/availability', { method: 'PATCH', body: { isAvailable: next } });
    } catch {
      setOn(!next);
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      disabled={busy}
      onClick={toggle}
      className={cx('flex w-full items-center justify-between rounded-2xl px-5 py-5 text-left text-white transition', on ? 'bg-green-700' : 'bg-stone-600')}
    >
      <span className="flex flex-col">
        <span className="text-xl font-bold">{on ? t('wh.available') : t('wh.unavailable')}</span>
        <span className="text-sm opacity-90">{on ? t('wh.availableHint') : t('wh.unavailableHint')}</span>
      </span>
      <span className={cx('flex h-9 w-16 items-center rounded-full bg-white/30 p-1', on ? 'justify-end' : 'justify-start')}>
        <span className="h-7 w-7 rounded-full bg-white" />
      </span>
    </button>
  );
}
