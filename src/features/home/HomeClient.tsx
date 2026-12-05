'use client';

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from '@/lib/api/client';
import { useT } from '@/lib/i18n/client';
import { pick } from '@/lib/i18n/pick';
import { useMine, usePublic } from '@/lib/query/mine';
import { SearchBox } from '../catalog/SearchBox';
import { HomeCity } from '../location/HomeCity';
import type { SavedLocation } from '../location/saved';
import type { Me, Place } from '../types';
import { AllServices } from './AllServices';
import { CityBarSkeleton, Tiles, TilesSkeleton } from './Tiles';

const HOUR = 60 * 60_000;

interface TopSkill {
  skillId: number;
  nameEn: string;
  nameHi: string;
}

/**
 * The data part of the home page, loaded in the browser with React Query: the city bar, the top
 * 10 kinds of work for that city (cached 1 hour) and "See all" (loaded when opened, cached 30 min).
 * The server sends only the frame, so the page appears at once.
 */
export function HomeClient({ initialLoc, loggedIn, userId }: { initialLoc: SavedLocation | null; loggedIn: boolean; userId: string }) {
  const { t, lang } = useT();
  const [picked, setPicked] = useState<SavedLocation | null>(initialLoc);

  // New device, logged in: no city cookie yet → use the city saved on the account.
  const me = useMine<Me>(userId, '/me', { enabled: loggedIn && !picked });
  const fromAccount = me.data?.cityId && me.data.stateId ? { stateId: me.data.stateId, cityId: me.data.cityId } : null;
  const loc = picked ?? fromAccount;
  const waitingForAccount = loggedIn && !picked && me.isPending;

  const states = usePublic<Place[]>('/locations/states', { staleTime: HOUR });
  const cities = usePublic<Place[]>(`/locations/states/${loc?.stateId}/cities`, { enabled: !!loc, staleTime: HOUR });
  const top = useQuery({
    queryKey: ['public', 'top', loc?.cityId ?? 'all'],
    queryFn: ({ signal }) => api<TopSkill[]>(loc ? `/categories/top?cityId=${loc.cityId}` : '/categories/top', { signal }),
    enabled: !waitingForAccount,
    staleTime: HOUR,
    gcTime: HOUR,
  });

  const city = loc ? cities.data?.find((c) => c.id === loc.cityId) : undefined;
  const state = loc ? states.data?.find((s) => s.id === loc.stateId) : undefined;
  const label = city ? [pick(lang, city), state && pick(lang, state)].filter(Boolean).join(', ') : null;
  const where = loc ? `&stateId=${loc.stateId}&cityId=${loc.cityId}` : '';

  return (
    <>
      <div className="mt-4">
        {!states.data || waitingForAccount || (loc && !cities.data) ? (
          <CityBarSkeleton />
        ) : (
          states.data.length > 0 && <HomeCity key={loc ? `${loc.stateId}.${loc.cityId}` : 'none'} states={states.data} current={loc && city ? loc : null} label={label} loggedIn={loggedIn} onSaved={setPicked} />
        )}
      </div>
      <div className="mt-4">
        <SearchBox />
      </div>

      <section className="mt-5 rounded-[14px] border border-line bg-white p-4" aria-labelledby="top-services">
        {!top.data ? (
          <>
            <div className="mb-3 h-5 w-48 animate-pulse rounded bg-slate-200" />
            {top.isError ? (
              <button type="button" onClick={() => void top.refetch()} className="rounded-xl border border-line bg-white px-4 py-2 text-sm font-semibold">{t('common.retry')}</button>
            ) : (
              <TilesSkeleton />
            )}
          </>
        ) : (
          <>
            <h2 id="top-services" className="mb-3 text-[15px] font-semibold">
              {city ? t('home.topIn', { city: pick(lang, city) }) : t('home.chooseService')}
            </h2>
            <Tiles list={top.data.map((s) => ({ id: s.skillId, nameEn: s.nameEn, nameHi: s.nameHi }))} lang={lang} where={where} />
          </>
        )}
      </section>

      <AllServices where={where} />
    </>
  );
}
