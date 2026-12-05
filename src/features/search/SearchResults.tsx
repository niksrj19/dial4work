'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Alert, Button, Chip, EmptyState, Input, cx } from '@/components/ui';
import { api } from '@/lib/api/client';
import { useUrlState } from '@/lib/hooks/useApi';
import { useDebounce } from '@/lib/hooks/useDebounce';
import { useT } from '@/lib/i18n/client';
import { pick } from '@/lib/i18n/pick';
import { usePublic } from '@/lib/query/mine';
import type { Place, SearchResult } from '../types';
import { WorkerCard } from './WorkerCard';

export const PAGE_SIZE = 10;

export interface SearchWhere {
  skillId?: string;
  q?: string;
  stateId?: string;
  cityId?: string;
  areaId?: string;
}

function ResultsSkeleton() {
  return (
    <ul className="flex flex-col gap-3" aria-busy="true" aria-label="Loading">
      {Array.from({ length: 5 }, (_, i) => (
        <li key={i} className="flex animate-pulse items-center gap-3 rounded-2xl border border-line bg-white p-3">
          <span className="h-14 w-14 rounded-full bg-slate-200" />
          <span className="flex flex-1 flex-col gap-2">
            <span className="h-4 w-1/2 rounded bg-slate-200" />
            <span className="h-3 w-2/3 rounded bg-slate-100" />
          </span>
        </li>
      ))}
    </ul>
  );
}

/**
 * Search results, in the browser. Sort, 4★+, the name filter and the page live in the URL;
 * each change is one API call (cached 1 hour, so going back to a page is instant). Typing in
 * the name box waits for a 300 ms pause, and a request for an older term is cancelled.
 */
export function SearchResults({ where }: { where: SearchWhere }) {
  const { t, lang } = useT();
  const url = useUrlState();
  const sort = url.get('sort') === 'distance' ? 'distance' : undefined;
  const minRating = url.get('minRating') ? '4' : undefined;
  const page = Math.max(1, Number(url.get('page')) || 1);

  // Name filter: typed text → (300 ms pause) → URL → API.
  const [nameInput, setNameInput] = useState(url.get('name') ?? '');
  const typed = useDebounce(nameInput.trim(), 300);
  const name = typed.length >= 2 ? typed : undefined;
  useEffect(() => {
    if ((url.get('name') ?? undefined) !== name) url.set({ name, page: undefined });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name]);

  const params = new URLSearchParams({ limit: String(PAGE_SIZE), offset: String((page - 1) * PAGE_SIZE) });
  for (const [k, v] of Object.entries({ ...where, sort, minRating, name })) if (v) params.set(k, v);
  const qs = params.toString();

  const results = useQuery({
    queryKey: ['search', qs],
    queryFn: ({ signal }) => api<SearchResult>(`/search/workers?${qs}`, { signal }),
    staleTime: 60 * 60_000,
    gcTime: 60 * 60_000,
    placeholderData: keepPreviousData, // keep the current page on screen while the next loads
  });

  // Labels for the location chip (cached lists).
  const cities = usePublic<Place[]>(`/locations/states/${where.stateId}/cities`, { enabled: !!where.stateId }).data;
  const areas = usePublic<Place[]>(`/locations/cities/${where.cityId}/areas`, { enabled: !!where.cityId && !!where.areaId }).data;
  const city = cities?.find((c) => String(c.id) === where.cityId);
  const area = areas?.find((a) => String(a.id) === where.areaId);

  const skillQuery: Record<string, string> = where.skillId ? { skillId: where.skillId } : where.q ? { q: where.q } : {};
  const wider: Record<string, string> = { ...skillQuery };
  if (where.stateId) wider.stateId = where.stateId;
  if (where.cityId) wider.cityId = where.cityId;
  const withoutArea = `/search?${new URLSearchParams(wider)}`;
  const goTo = (p: number) => {
    url.set({ page: p > 1 ? p : undefined });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const data = results.data;
  const pages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;
  const profileQs = new URLSearchParams({ ...(data?.skill && { skillId: String(data.skill.id) }), ...(where.areaId && { areaId: where.areaId }) }).toString();

  return (
    <div className="flex flex-col gap-4">
      {/* Filters: each is an API call, never a server re-render */}
      <div className="flex flex-wrap gap-2">
        <Link href={`/search?${new URLSearchParams({ ...skillQuery, pick: '1' })}`} className="rounded-full border border-brand-600 bg-brand-50 px-4 py-2 text-sm font-semibold text-brand-700">
          {[city && pick(lang, city), area ? pick(lang, area) : t('search.allAreas')].filter(Boolean).join(' · ')} ▾
        </Link>
        <Chip active={!!sort} onClick={() => url.set({ sort: sort ? undefined : 'distance', page: undefined })}>{t('search.sortDistance')}</Chip>
        <Chip active={!!minRating} onClick={() => url.set({ minRating: minRating ? undefined : '4', page: undefined })}>{t('search.minRating')}</Chip>
      </div>

      <Input type="search" value={nameInput} onChange={(e) => setNameInput(e.target.value)} placeholder={t('search.byName')} aria-label={t('search.byName')} autoComplete="off" />

      {results.isError && !data ? (
        <div className="flex flex-col items-start gap-2">
          <Alert>{results.error.message}</Alert>
          <Button variant="secondary" onClick={() => void results.refetch()}>{t('common.retry')}</Button>
        </div>
      ) : !data ? (
        <ResultsSkeleton />
      ) : !data.skill ? (
        <EmptyState title={t('search.unknownSkill')} />
      ) : data.items.length === 0 ? (
        <EmptyState
          title={name ? t('search.noNameMatch', { name }) : t('search.none')}
          action={where.areaId && !name ? <Link className="font-semibold text-brand-700 underline" href={withoutArea}>{t('search.tryCity')}</Link> : undefined}
        />
      ) : (
        <>
          <p className="text-sm text-muted" aria-live="polite">{t('search.found', { n: data.total })}</p>
          <ul className={cx('flex flex-col gap-3 transition-opacity', results.isFetching && 'opacity-60')}>
            {data.items.map((w) => (
              <WorkerCard key={w.id} w={w} href={`/workers/${w.id}?${profileQs}`} lang={lang} t={t} />
            ))}
          </ul>

          {pages > 1 && (
            <nav className="flex items-center justify-between gap-2" aria-label={t('search.pages')}>
              <Button variant="secondary" disabled={page <= 1 || results.isFetching} onClick={() => goTo(page - 1)}>‹ {t('search.prev')}</Button>
              <span className="text-sm text-muted">{t('search.pageOf', { page, pages })}</span>
              <Button variant="secondary" disabled={page >= pages || results.isFetching} onClick={() => goTo(page + 1)}>{t('search.next')} ›</Button>
            </nav>
          )}

          {data.suggestWiderArea && !name && (
            <p className="text-center">
              <Link className="font-semibold text-brand-700 underline" href={withoutArea}>{t('search.tryCity')}</Link>
            </p>
          )}
        </>
      )}
    </div>
  );
}
