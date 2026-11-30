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
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-white px-4 py-3">
        <span className="min-w-0 truncate font-semibold"><span aria-hidden>📍 </span>{label}</span>
        <Button variant="secondary" onClick={() => setEditing(true)}>{t('loc.change')}</Button>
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
