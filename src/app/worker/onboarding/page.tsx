import { AppShell } from '@/components/layout/AppShell';
import { getCategories, getCurrentAgreement, getStates } from '@/features/catalog/api';
import { OnboardingWizard } from '@/features/onboarding/OnboardingWizard';
import type { Me, WorkerProfile } from '@/features/types';
import { serverApi } from '@/lib/api/server';
import { getT } from '@/lib/i18n/server';

export default async function WorkerOnboardingPage() {
  const { lang } = await getT();
  const [me, profile, categories, states, agreement] = await Promise.all([
    serverApi<Me>('/me'),
    serverApi<WorkerProfile>('/workers/me/profile'),
    getCategories(),
    getStates(),
    getCurrentAgreement(lang),
  ]);
  return (
    <AppShell back="/worker" nav={false}>
      <OnboardingWizard me={me} profile={profile} categories={categories} states={states} agreement={agreement} />
    </AppShell>
  );
}
