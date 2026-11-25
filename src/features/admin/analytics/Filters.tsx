'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useTransition } from 'react';
import { Chip, Select } from '@/components/ui';
import { useT } from '@/lib/i18n/client';
import { pick } from '@/lib/i18n/pick';

import { PERIODS } from './periods';

/** One row of filters above every chart; state lives in the URL so views are shareable. */
export function Filters({ days, cityId, cities, updatedAt }: { days: number; cityId?: number; cities: { cityId: number; nameEn: string; nameHi: string }[]; updatedAt: string }) {
  const { t, lang } = useT();
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const [pending, start] = useTransition();

  const set = (key: string, value?: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    start(() => router.push(`${path}?${next}`, { scroll: false }));
  };
  const label = { 1: t('an.today'), 7: t('an.days7'), 30: t('an.days30'), 90: t('an.days90') } as const;
  const time = new Date(updatedAt).toLocaleTimeString(lang === 'hi' ? 'hi-IN' : 'en-IN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' });

  return (
    <div className="flex flex-wrap items-center gap-2" aria-busy={pending}>
      <div role="group" aria-label="Period" className="flex flex-wrap gap-2">
        {PERIODS.map((d) => (
          <Chip key={d} active={d === days} onClick={() => set('days', d === 30 ? undefined : String(d))}>
            {label[d]}
          </Chip>
        ))}
      </div>
      <div className="w-48">
        <Select aria-label={t('an.city')} value={cityId ?? ''} onChange={(e) => set('cityId', e.target.value || undefined)} className="!h-10 !min-h-10 text-sm">
          <option value="">{t('an.allCities')}</option>
          {cities.map((c) => (
            <option key={c.cityId} value={c.cityId}>{pick(lang, c)}</option>
          ))}
        </Select>
      </div>
      <span className={`ml-auto text-xs ${pending ? 'text-brand-700' : 'text-muted'}`}>{pending ? '…' : t('an.updated', { time })}</span>
    </div>
  );
}
