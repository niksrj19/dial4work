import { AppShell } from '@/components/layout/AppShell';
import { RateForm } from '@/features/reviews/RateForm';
import { getT } from '@/lib/i18n/server';

export default async function RatePage({ params, searchParams }: { params: Promise<{ leadId: string }>; searchParams: Promise<{ name?: string }> }) {
  const [{ leadId }, { name }, { t }] = await Promise.all([params, searchParams, getT()]);
  return (
    <AppShell title={t('rate.title', { name: name ?? '' })} back="/contacts" nav={false}>
      <div className="mx-auto max-w-md">
        <RateForm leadId={leadId} />
      </div>
    </AppShell>
  );
}
