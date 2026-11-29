import { redirect } from 'next/navigation';
import { AppShell } from '@/components/layout/AppShell';
import { getCategories, getStates } from '@/features/catalog/api';
import { getSavedLocation } from '@/features/location/server';
import { LocationPicker } from '@/features/search/LocationPicker';
import { SearchResults } from '@/features/search/SearchResults';
import { getSession } from '@/lib/api/server';
import { getT } from '@/lib/i18n/server';
import { pick } from '@/lib/i18n/pick';

type SP = Record<string, string | undefined>;

/**
 * Two steps on one URL:
 *  1. no city yet → use the person's saved city, or ask (state / city / area); ?pick=1 asks again
 *  2. city (and maybe area) chosen → results load in the browser (SearchResults): filters,
 *     paging and the name box are API calls, cached for an hour — no server re-render.
 */
export default async function SearchPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const { t, lang } = await getT();
  const skillQuery: Record<string, string> = sp.skillId ? { skillId: sp.skillId } : sp.q ? { q: sp.q } : {};
  const categories = await getCategories(); // cached; only for the page title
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

  return (
    <AppShell title={skillLabel} back="/">
      <SearchResults where={{ skillId: sp.skillId, q: sp.skillId ? undefined : sp.q, stateId: sp.stateId, cityId: sp.cityId, areaId: sp.areaId }} />
    </AppShell>
  );
}
