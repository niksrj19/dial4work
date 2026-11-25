import { getSession } from '@/lib/api/server';
import { BottomNav, SideLinks } from './BottomNav';
import { TopBar } from './TopBar';

/**
 * Standard page frame: header, centred content column (mobile-first, max 768px on large
 * screens), role-aware navigation. Server Component — reads the session once per request.
 */
export async function AppShell({ title, back, children, nav = true, wide = false }: { title?: string; back?: string | true; children: React.ReactNode; nav?: boolean; /** dashboards: up to 1280px on desktop */ wide?: boolean }) {
  const session = await getSession();
  return (
    <>
      <TopBar title={title} back={back} wide={wide} />
      {nav && <SideLinks roles={session?.roles ?? null} wide={wide} />}
      <main className={`mx-auto w-full ${wide ? 'max-w-7xl' : 'max-w-3xl'} px-4 py-5 ${nav ? 'pb-28 md:pb-10' : 'pb-10'}`}>{children}</main>
      {nav && <BottomNav roles={session?.roles ?? null} />}
    </>
  );
}
