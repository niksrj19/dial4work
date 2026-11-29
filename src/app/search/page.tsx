import Link from 'next/link';
import { redirect } from 'next/navigation';
import { AppShell } from '@/components/layout/AppShell';
import { Alert, Chip, EmptyState } from '@/components/ui';
import { getAreas, getCategories, getCities, getStates } from '@/features/catalog/api';
import { LocationPicker } from '@/features/search/LocationPicker';
import { WorkerCard } from '@/features/search/WorkerCard';
import { getSavedLocation } from '@/features/location/server';
import { getSession } from '@/lib/api/server';
import { searchWorkers } from '@/features/workers/api';
import { ApiError } from '@/lib/api/errors';
import { getT } from '@/lib/i18n/server';
import { pick } from '@/lib/i18n/pick';
import { LoadMore } from '@/features/search/LoadMore';

/** Results per page (first page server-rendered, the rest via "Show more"). */
const PAGE_SIZE = 30;

type SP = Record<string, string | undefined>;

/**
 * Two steps on one URL:
 *  1. no city yet → use the person's saved city, or ask (state / city / area); ?pick=1 asks again
 *  2. city (and maybe area) chosen → results, rendered on the server (no-store)
 */
export default async function SearchPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const { t, lang } = await getT();
  const skillQuery: Record<string, string> = sp.skillId ? { skillId: sp.skillId } : sp.q ? { q: sp.q } : {};
  const categories = await getCategories();
  const skill = categories.flatMap((c) => c.skills).find((s) => String(s.id) === sp.skillId);
  const skillLabel = skill ? pick(lang, skill) : sp.q ?? '';

  if (!sp.cityId && !sp.areaId) {
    const saved = await getSavedLocation();
    if (saved && !sp.pick) redirect(`/search?${new URLSearchParams({ ...skillQuery, stateId: String(saved.stateId), cityId: String(saved.cityId) })}`);
    const [states, session] = await Promise.all([getStates(), getSession()]);
    return (
      <AppShell title={skillLabel || t('search.whereTitle')} back="/">
        <h2 className="text-2xl font-bold">{t('search.whereTitle')}</h2>
        <p className="mb-5 mt-1 text-muted">{t('search.whereHint')}</p>
        <LocationPicker states={states} baseQuery={skillQuery} initial={saved ?? undefined} remember={{ loggedIn: !!session }} />
      </AppShell>
    );
  }

  let result;
  try {
    result = await searchWorkers({ ...skillQuery, cityId: sp.cityId, areaId: sp.areaId, stateId: sp.stateId, sort: sp.sort, minRating: sp.minRating, limit: PAGE_SIZE });
  } catch (err) {
    return (
      <AppShell title={skillLabel} back="/">
        <Alert>{err instanceof ApiError ? err.message : t('common.retry')}</Alert>
      </AppShell>
    );
  }

  // Labels for the location chips (cached lookups).
  const cityId = Number(sp.cityId);
  const stateId = Number(sp.stateId);
  const [cities, areas] = await Promise.all([stateId ? getCities(stateId) : [], cityId ? getAreas(cityId) : []]);
  const city = cities.find((c) => c.id === cityId);
  const area = areas.find((a) => String(a.id) === sp.areaId);

  const base = { ...skillQuery, ...(sp.stateId && { stateId: sp.stateId }), ...(sp.cityId && { cityId: sp.cityId }), ...(sp.areaId && { areaId: sp.areaId }) } as Record<string, string>;
  const link = (extra: Record<string, string | undefined>) => {
    const qs = new URLSearchParams({ ...base, ...(sp.sort && { sort: sp.sort }), ...(sp.minRating && { minRating: sp.minRating }) });
    for (const [k, v] of Object.entries(extra)) v === undefined ? qs.delete(k) : qs.set(k, v);
    return `/search?${qs}`;
  };
  const profileQs = new URLSearchParams({ ...(result.skill && { skillId: String(result.skill.id) }), ...(sp.areaId && { areaId: sp.areaId }) });

  return (
    <AppShell title={result.skill ? pick(lang, result.skill) : skillLabel} back="/">
      <div className="mb-4 flex flex-wrap gap-2">
        <Link href={`/search?${new URLSearchParams({ ...skillQuery, pick: '1' })}`} className="rounded-full border border-brand-600 bg-brand-50 px-4 py-2 text-sm font-semibold text-brand-700">
          {[city && pick(lang, city), area ? pick(lang, area) : t('search.allAreas')].filter(Boolean).join(' · ')} ▾
        </Link>
        <Link href={link({ sort: sp.sort === 'distance' ? undefined : 'distance' })}>
          <Chip active={sp.sort === 'distance'}>{t('search.sortDistance')}</Chip>
        </Link>
        <Link href={link({ minRating: sp.minRating ? undefined : '4' })}>
          <Chip active={!!sp.minRating}>{t('search.minRating')}</Chip>
        </Link>
      </div>

      {!result.skill ? (
        <EmptyState title={t('search.unknownSkill')} />
      ) : result.items.length === 0 ? (
        <EmptyState
          title={t('search.none')}
          action={sp.areaId ? <Link className="font-semibold text-brand-700 underline" href={link({ areaId: undefined })}>{t('search.tryCity')}</Link> : undefined}
        />
      ) : (
        <>
          <p className="mb-3 text-sm text-muted">{t('search.found', { n: result.total })}</p>
          <ul className="flex flex-col gap-3">
            {result.items.map((w) => (
              <WorkerCard key={w.id} w={w} href={`/workers/${w.id}?${profileQs}`} lang={lang} t={t} />
            ))}
          </ul>
          <LoadMore
            query={{ ...base, ...(sp.sort && { sort: sp.sort }), ...(sp.minRating && { minRating: sp.minRating }) }}
            firstCount={result.items.length}
            total={result.total}
            pageSize={PAGE_SIZE}
            profileQs={profileQs.toString()}
          />
          {result.suggestWiderArea && (
            <p className="mt-4 text-center">
              <Link className="font-semibold text-brand-700 underline" href={link({ areaId: undefined })}>
                {t('search.tryCity')}
              </Link>
            </p>
          )}
        </>
      )}
    </AppShell>
  );
}
