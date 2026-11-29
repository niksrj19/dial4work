'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Button, Field, Select } from '@/components/ui';
import { api } from '@/lib/api/client';
import { useT } from '@/lib/i18n/client';
import { pick } from '@/lib/i18n/pick';
import { saveLocation } from '../location/client';
import type { Place } from '../types';

/**
 * State → City → Area dropdowns (no GPS in phase 1). Lists come from the API and are cached
 * by the browser/BFF; the chosen place goes into the URL so results are shareable.
 */
export function LocationPicker({
  states,
  baseQuery,
  initial,
  submitLabel,
  onPick,
  remember,
}: {
  states: Place[];
  baseQuery?: Record<string, string>;
  initial?: { stateId?: number; cityId?: number; areaId?: number };
  submitLabel?: string;
  /** If given, called instead of navigating (used by worker onboarding). */
  onPick?: (p: { stateId: number; cityId: number; areaId?: number }) => void;
  /** Search: also remember the chosen city for next time (device, and account when logged in). */
  remember?: { loggedIn: boolean };
}) {
  const { t, lang } = useT();
  const router = useRouter();
  const [stateId, setStateId] = useState<number | ''>(initial?.stateId ?? (states.length === 1 ? states[0].id : ''));
  const [cityId, setCityId] = useState<number | ''>(initial?.cityId ?? '');
  const [areaId, setAreaId] = useState<number | ''>(initial?.areaId ?? '');
  const [cities, setCities] = useState<Place[]>([]);
  const [areas, setAreas] = useState<Place[]>([]);

  useEffect(() => {
    setCities([]);
    if (stateId) api<Place[]>(`/locations/states/${stateId}/cities`).then(setCities).catch(() => undefined);
  }, [stateId]);

  useEffect(() => {
    setAreas([]);
    if (cityId) api<Place[]>(`/locations/cities/${cityId}/areas`).then(setAreas).catch(() => undefined);
  }, [cityId]);

  const submit = () => {
    if (!stateId || !cityId) return;
    if (onPick) return onPick({ stateId, cityId, areaId: areaId || undefined });
    const qs = new URLSearchParams({ ...baseQuery, stateId: String(stateId), cityId: String(cityId), ...(areaId ? { areaId: String(areaId) } : {}) });
    if (remember) void saveLocation({ stateId, cityId }, remember.loggedIn).catch(() => undefined);
    router.push(`/search?${qs}`);
  };

  return (
    <div className="flex flex-col gap-4">
      <Field label={t('search.state')}>
        <Select value={stateId} onChange={(e) => { setStateId(Number(e.target.value) || ''); setCityId(''); setAreaId(''); }}>
          <option value="">{t('search.select')}</option>
          {states.map((s) => <option key={s.id} value={s.id}>{pick(lang, s)}</option>)}
        </Select>
      </Field>
      <Field label={t('search.city')}>
        <Select value={cityId} disabled={!stateId} onChange={(e) => { setCityId(Number(e.target.value) || ''); setAreaId(''); }}>
          <option value="">{t('search.select')}</option>
          {cities.map((c) => <option key={c.id} value={c.id}>{pick(lang, c)}</option>)}
        </Select>
      </Field>
      <Field label={t('search.area')}>
        <Select value={areaId} disabled={!cityId} onChange={(e) => setAreaId(Number(e.target.value) || '')}>
          <option value="">{onPick ? t('search.select') : t('search.allAreas')}</option>
          {areas.map((a) => <option key={a.id} value={a.id}>{pick(lang, a)}</option>)}
        </Select>
      </Field>
      <Button size="lg" full disabled={!stateId || !cityId || (!!onPick && !areaId)} onClick={submit}>
        {submitLabel ?? t('search.showWorkers')}
      </Button>
    </div>
  );
}
