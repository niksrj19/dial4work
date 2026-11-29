import { AppShell } from '@/components/layout/AppShell';
import { WorkerProfileClient } from '@/features/workers/WorkerProfileClient';
import { getSession } from '@/lib/api/server';

/** Public worker profile: frame at once (cookie read only); profile + reviews load in the browser, cached 1 h. */
export default async function WorkerProfilePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const [{ id }, sp, session] = await Promise.all([params, searchParams, getSession()]);
  const returnTo = `/workers/${id}?${new URLSearchParams({ ...(sp.skillId && { skillId: sp.skillId }), ...(sp.areaId && { areaId: sp.areaId }) })}`;
  return (
    <AppShell back={true}>
      <WorkerProfileClient id={id} skillId={Number(sp.skillId) || undefined} areaId={Number(sp.areaId) || undefined} roles={session?.roles ?? null} returnTo={returnTo} />
    </AppShell>
  );
}
