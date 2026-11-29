import Link from 'next/link';
import { Suspense } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { SearchBox } from '@/features/catalog/SearchBox';
import { AllServices } from '@/features/home/AllServices';
import { CitySection, TopSection } from '@/features/home/sections';
import { CityBarSkeleton, TilesSkeleton } from '@/features/home/Tiles';
import { getSavedLocation } from '@/features/location/server';
import { ModeSwitch } from '@/features/mode/ModeSwitch';
import { getSession } from '@/lib/api/server';
import { getT } from '@/lib/i18n/server';

/**
 * Home, streamed: the header, title and search box are sent at once (they need no data);
 * the city bar and the top 10 arrive as soon as their data is ready, each with a placeholder of
 * the same shape. "See all services" loads only when opened.
 */
export default async function HomePage() {
  // Cookie reads only — no API calls before the first bytes go out.
  const [{ t }, session] = await Promise.all([getT(), getSession()]);
  return (
    <AppShell>
      <section className="flex flex-col gap-4">
        {session?.roles.includes('worker') && <ModeSwitch roles={session.roles} current="customer" />}
        <h1 className="text-2xl font-bold leading-snug sm:text-3xl">{t('home.title')}</h1>
        <Suspense fallback={<CityBarSkeleton />}>
          <CitySection />
        </Suspense>
        <SearchBox />
      </section>

      <section className="mt-6" aria-labelledby="top-services">
        <Suspense
          fallback={
            <>
              <div className="mb-3 h-5 w-48 animate-pulse rounded bg-stone-200" />
              <TilesSkeleton />
            </>
          }
        >
          <TopSection />
        </Suspense>
      </section>

      <Suspense fallback={null}>
        <AllServicesWithCity />
      </Suspense>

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

async function AllServicesWithCity() {
  const loc = await getSavedLocation();
  return <AllServices where={loc ? `&stateId=${loc.stateId}&cityId=${loc.cityId}` : ''} />;
}
