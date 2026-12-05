'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Button, Card } from '@/components/ui';
import { useT } from '@/lib/i18n/client';
import type { Place } from '../types';
import { CityPicker } from './CityPicker';
import { saveLocation } from './client';
import { formatLocation, LOCATION_COOKIE, SavedLocation } from './saved';

/**
 * Home page city: asked once ("Where do you need work done?"), then shown as
 * "📍 Ajmer, Rajasthan · Change". Saved on the device and, when logged in, on the account.
 */
export function HomeCity({ states, current, label, loggedIn, onSaved }: { states: Place[]; current: SavedLocation | null; label: string | null; loggedIn: boolean; onSaved?: (loc: SavedLocation) => void }) {
  const { t } = useT();
  const router = useRouter();
  const [editing, setEditing] = useState(!current);
  // City came from the account (new device): keep it on this device too, so later visits skip the lookup.
  useEffect(() => {
    if (current && !document.cookie.split('; ').some((c) => c.startsWith(`${LOCATION_COOKIE}=`))) {
      document.cookie = `${LOCATION_COOKIE}=${formatLocation(current)}; path=/; max-age=${365 * 86_400}; samesite=lax`;
    }
  }, [current]);
  const save = async (loc: SavedLocation) => {
    await saveLocation(loc, loggedIn);
    setEditing(false);
    if (onSaved) onSaved(loc);
    else router.refresh();
  };

  if (!editing && current) {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-line bg-white py-2 pl-3 pr-2">
        <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 shrink-0 text-brand-600">
          <path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z" />
          <circle cx="12" cy="10" r="2.5" />
        </svg>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-[11px] font-medium uppercase tracking-[0.04em] text-muted">{t('loc.yourCity')}</span>
          <span className="truncate text-[15px] font-semibold">{label}</span>
        </span>
        <button type="button" onClick={() => setEditing(true)} className="h-11 shrink-0 rounded-lg px-3 text-sm font-semibold text-brand-600 hover:bg-brand-50">
          {t('loc.change')}
        </button>
      </div>
    );
  }
  return (
    <Card className="flex flex-col gap-3 border-brand-200 bg-brand-50">
      <div>
        <h2 className="text-lg font-bold">{t('loc.askTitle')}</h2>
        <p className="text-sm text-muted">{t('loc.askHint')}</p>
      </div>
      <CityPicker states={states} initial={current} onSave={save} submitLabel={t('loc.showWork')} />
      {current && <Button variant="ghost" onClick={() => setEditing(false)}>{t('common.cancel')}</Button>}
    </Card>
  );
}
