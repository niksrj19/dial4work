import { cookies } from 'next/headers';
import { MODE_COOKIE } from '@/features/mode/mode';
import { getSession } from '@/lib/api/server';
import { BottomNav, SideLinks } from './BottomNav';
import { PageHeading } from './PageHeading';

/**
 * Standard page frame (the app header itself is in the root layout): page title, centred content column (mobile-first, max 768px on large
 * screens), role-aware navigation. Server Component — reads the session once per request.
 */
export async function AppShell({ title, back, children, nav = true, wide = false }: { title?: string; back?: string | true; children: React.ReactNode; nav?: boolean; /** dashboards: up to 1280px on desktop */ wide?: boolean }) {
  const [session, jar] = await Promise.all([getSession(), cookies()]);
  const savedMode = jar.get(MODE_COOKIE)?.value; // worker / customer side, for people who are both
  return (
    <>
      {nav && <SideLinks roles={session?.roles ?? null} wide={wide} savedMode={savedMode} />}
      <main className={`mx-auto w-full ${wide ? 'max-w-7xl' : 'max-w-3xl'} px-4 py-5 ${nav ? 'pb-28 md:pb-10' : 'pb-10'}`}>
        <PageHeading title={title} back={back} />
        {children}
      </main>
      {nav && <BottomNav roles={session?.roles ?? null} savedMode={savedMode} />}
    </>
  );
}
