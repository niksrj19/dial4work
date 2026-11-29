'use client';

import { useState } from 'react';
import { Alert, Button, Card } from '@/components/ui';
import { api } from '@/lib/api/client';
import { useAction } from '@/lib/hooks/useAction';
import { useRefreshMine } from '@/lib/query/mine';
import { useT } from '@/lib/i18n/client';
import { pick } from '@/lib/i18n/pick';
import { CityPicker } from '../location/CityPicker';
import { saveLocation } from '../location/client';
import type { SavedLocation } from '../location/saved';
import { MAX_SKILLS, SkillPicker } from '../onboarding/SkillPicker';
import type { Category, Place } from '../types';

/** Customers: the city search and the home page use. */
export function CityCard({ states, current }: { states: Place[]; current: SavedLocation | null }) {
  const { t } = useT();
  const refresh = useRefreshMine();
  const [saved, setSaved] = useState(false);
  return (
    <Card className="flex flex-col gap-3">
      <div>
        <h2 className="text-[15px] font-semibold">{t('loc.cardTitle')}</h2>
        <p className="text-sm text-muted">{t('loc.cardHint')}</p>
      </div>
      <CityPicker
        states={states}
        initial={current}
        onSave={async (loc) => {
          await saveLocation(loc, true);
          setSaved(true);
          refresh();
        }}
      />
      {saved && <Alert tone="success">{t('loc.saved')}</Alert>}
    </Card>
  );
}

/** Workers: change the kinds of work they are listed under (1–10). Search updates straight away. */
export function MyWorkCard({ categories, initial }: { categories: Category[]; initial: { id: number; nameEn: string; nameHi: string }[] }) {
  const { t, lang } = useT();
  const [current, setCurrent] = useState(initial);
  const [editing, setEditing] = useState(false);
  const [ids, setIds] = useState(initial.map((s) => s.id));
  const [saved, setSaved] = useState(false);
  const refreshWork = useRefreshMine();
  const save = useAction(async () => {
    const profile = await api<{ skills: { id: number; nameEn: string; nameHi: string }[] }>('/workers/me/skills', { method: 'PUT', body: { skillIds: ids } });
    setCurrent(profile.skills);
    setEditing(false);
    setSaved(true);
    refreshWork();
  });

  return (
    <Card className="flex flex-col gap-3">
      <div>
        <h2 className="text-[15px] font-semibold">{t('mywork.title')}</h2>
        <p className="text-sm text-muted">{t('mywork.hint')}</p>
      </div>
      {!editing ? (
        <>
          <ul className="flex flex-wrap gap-2">
            {current.map((s) => (
              <li key={s.id} className="rounded-full bg-brand-50 px-3 py-1.5 text-sm font-semibold text-brand-700">{pick(lang, s)}</li>
            ))}
          </ul>
          {saved && <Alert tone="success">{t('mywork.saved')}</Alert>}
          <div>
            <Button variant="secondary" onClick={() => { setIds(current.map((s) => s.id)); setSaved(false); setEditing(true); }}>{t('mywork.edit')}</Button>
          </div>
        </>
      ) : (
        <>
          <SkillPicker categories={categories} value={ids} onChange={setIds} />
          {save.error && <Alert>{save.error}</Alert>}
          <div className="flex gap-2">
            <Button disabled={ids.length < 1 || ids.length > MAX_SKILLS || save.pending} onClick={() => save.run()}>{t('common.save')}</Button>
            <Button variant="ghost" onClick={() => setEditing(false)}>{t('common.cancel')}</Button>
          </div>
        </>
      )}
    </Card>
  );
}
