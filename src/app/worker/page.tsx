import { AppShell } from '@/components/layout/AppShell';
import { WorkerHomeClient } from '@/features/worker/WorkerHomeClient';
import { getSession } from '@/lib/api/server';

/** Worker home (worker role only — lib/rbac.ts). The server sends the frame only; data loads in the browser, cached 5 minutes. */
export default async function WorkerHomePage() {
  const session = await getSession();
  return (
    <AppShell>
      <WorkerHomeClient userId={session!.userId} />
    </AppShell>
  );
}
