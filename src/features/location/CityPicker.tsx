'use client';

import { useEffect, useState } from 'react';
import { Alert, Button, Field, Select } from '@/components/ui';
import { api } from '@/lib/api/client';
import { useAction } from '@/lib/hooks/useAction';
import { useT } from '@/lib/i18n/client';
import { pick } from '@/lib/i18n/pick';
import type { Place } from '../types';
import type { SavedLocation } from './saved';

/** State → City, then Save. Used on the home page and in Account. */
export function CityPicker({ states, initial, onSave, submitLabel }: { states: Place[]; initial?: SavedLocation | null; onSave: (loc: SavedLocation) => Promise<void>; submitLabel?: string }) {
  const { t, lang } = useT();
  const [stateId, setStateId] = useState<number | ''>(initial?.stateId ?? (states.length === 1 ? states[0].id : ''));
  const [cityId, setCityId] = useState<number | ''>(initial?.cityId ?? '');
  const [cities, setCities] = useState<Place[]>([]);

  useEffect(() => {
    setCities([]);
    if (stateId) api<Place[]>(`/locations/states/${stateId}/cities`).then(setCities).catch(() => undefined);
  }, [stateId]);

  const save = useAction(async () => {
    if (stateId && cityId) await onSave({ stateId, cityId });
  });
  const unchanged = initial?.cityId === cityId && initial?.stateId === stateId;

  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={t('search.state')}>
          <Select value={stateId} onChange={(e) => { setStateId(Number(e.target.value) || ''); setCityId(''); }}>
            <option value="">{t('search.select')}</option>
            {states.map((s) => <option key={s.id} value={s.id}>{pick(lang, s)}</option>)}
          </Select>
        </Field>
        <Field label={t('search.city')}>
          <Select value={cityId} disabled={!stateId} onChange={(e) => setCityId(Number(e.target.value) || '')}>
            <option value="">{t('search.select')}</option>
            {cities.map((c) => <option key={c.id} value={c.id}>{pick(lang, c)}</option>)}
          </Select>
        </Field>
      </div>
      {save.error && <Alert>{save.error}</Alert>}
      <Button size="lg" full disabled={!stateId || !cityId || unchanged || save.pending} onClick={() => save.run()}>
        {submitLabel ?? t('common.save')}
      </Button>
    </div>
  );
}
