import Link from 'next/link';
import { cookies } from 'next/headers';
import { AppShell } from '@/components/layout/AppShell';
import { HomeClient } from '@/features/home/HomeClient';
import { LOCATION_COOKIE, parseLocation } from '@/features/location/saved';
import { ModeSwitch } from '@/features/mode/ModeSwitch';
import { getSession } from '@/lib/api/server';
import { getT } from '@/lib/i18n/server';

/**
 * Home ("Hire a worker"). The server sends only the frame — title, search box — after reading
 * cookies (language, login, saved city); it makes no API call. The city bar, the top 10 and
 * "See all" load in the browser through React Query (top 10: 1 hour, See all: 30 minutes).
 */
export default async function HomePage() {
  const [{ t }, session, jar] = await Promise.all([getT(), getSession(), cookies()]);
  const initialLoc = parseLocation(jar.get(LOCATION_COOKIE)?.value);
  return (
    <AppShell>
      <section className="flex flex-col gap-4">
        {session?.roles.includes('worker') && <ModeSwitch roles={session.roles} current="customer" />}
        <div>
          <h1 className="text-2xl font-bold leading-snug tracking-tight sm:text-3xl">{t('home.title')}</h1>
          <p className="mt-1 text-sm text-muted">{t('home.subtitle')}</p>
        </div>
      </section>

      <HomeClient initialLoc={initialLoc} loggedIn={!!session} userId={session?.userId ?? ''} />

      {!session && (
        <section className="mt-6 flex items-center justify-between gap-4 rounded-[14px] border border-brand-200 bg-brand-50 p-4">
          <p className="font-semibold text-brand-700">{t('home.forWorkers')}</p>
          <Link href="/login?next=/onboarding/role" className="shrink-0 rounded-xl bg-brand-600 px-4 py-3 text-sm font-semibold text-white">
            {t('home.joinAsWorker')}
          </Link>
        </section>
      )}
    </AppShell>
  );
}
