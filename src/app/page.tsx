import Link from 'next/link';
import { AppShell } from '@/components/layout/AppShell';
import { getCategories, getCities, getStates, getTopSkills } from '@/features/catalog/api';
import { SearchBox } from '@/features/catalog/SearchBox';
import { HomeCity } from '@/features/location/HomeCity';
import { getSavedLocation } from '@/features/location/server';
import { getSession } from '@/lib/api/server';
import { getT } from '@/lib/i18n/server';
import { pick } from '@/lib/i18n/pick';

interface Tile {
  id: number;
  nameEn: string;
  nameHi: string;
}

/**
 * Home: the person's city (asked once), the 10 most wanted kinds of work there, then everything.
 * Top 10 and the catalog are cached per city for a day (API and Next.js), so most visits never
 * reach the database.
 */
export default async function HomePage() {
  const [{ t, lang }, session, loc, states, categories] = await Promise.all([getT(), getSession(), getSavedLocation(), getStates(), getCategories()]);
  const [top, cities] = await Promise.all([getTopSkills(loc?.cityId), loc ? getCities(loc.stateId) : Promise.resolve([])]);

  const city = loc ? cities.find((c) => c.id === loc.cityId) : undefined;
  const state = loc ? states.find((s) => s.id === loc.stateId) : undefined;
  const label = city ? [pick(lang, city), state && pick(lang, state)].filter(Boolean).join(', ') : null;
  const where = loc ? `&stateId=${loc.stateId}&cityId=${loc.cityId}` : '';

  const topTiles: Tile[] = top.map((s) => ({ id: s.skillId, nameEn: s.nameEn, nameHi: s.nameHi }));
  const topIds = new Set(topTiles.map((s) => s.id));
  const rest: Tile[] = categories.flatMap((c) => c.skills).filter((s) => !topIds.has(s.id));

  const tiles = (list: Tile[]) => (
    <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5">
      {list.map((s) => (
        <li key={s.id}>
          <Link href={`/search?skillId=${s.id}${where}`} className="flex h-full flex-col items-center gap-2 rounded-2xl border border-line bg-white px-2 py-4 text-center hover:border-brand-600">
            <span aria-hidden className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-100 text-lg font-bold text-brand-700">
              {s.nameEn.slice(0, 2)}
            </span>
            <span className="text-sm font-semibold">{pick(lang, s)}</span>
            <span className="text-xs text-muted">{lang === 'hi' ? s.nameEn : s.nameHi}</span>
          </Link>
        </li>
      ))}
    </ul>
  );

  return (
    <AppShell>
      <section className="flex flex-col gap-4">
        <h1 className="text-2xl font-bold leading-snug sm:text-3xl">{t('home.title')}</h1>
        {states.length > 0 && <HomeCity states={states} current={loc && city ? loc : null} label={label} loggedIn={!!session} />}
        <SearchBox />
      </section>

      <section className="mt-6" aria-labelledby="top-services">
        <h2 id="top-services" className="mb-3 text-base font-semibold">
          {city ? t('home.topIn', { city: pick(lang, city) }) : t('home.chooseService')}
        </h2>
        {tiles(topTiles)}
      </section>

      {rest.length > 0 && (
        <details className="mt-6 group">
          <summary className="flex cursor-pointer list-none items-center justify-between rounded-2xl border border-line bg-white px-4 py-3 font-semibold">
            {t('home.allServices', { n: rest.length + topTiles.length })}
            <span aria-hidden className="transition-transform group-open:rotate-180">⌄</span>
          </summary>
          <div className="mt-3">{tiles(rest)}</div>
        </details>
      )}

      {!session && (
        <section className="mt-8 flex items-center justify-between gap-4 rounded-2xl bg-brand-50 p-4">
          <p className="font-semibold text-brand-700">{t('home.forWorkers')}</p>
          <Link href="/login?next=/onboarding/role" className="shrink-0 rounded-xl bg-brand-600 px-4 py-3 text-sm font-semibold text-white">
            {t('home.joinAsWorker')}
          </Link>
        </section>
      )}
    </AppShell>
  );
}
