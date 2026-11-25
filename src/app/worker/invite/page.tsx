import { AppShell } from '@/components/layout/AppShell';
import { Card } from '@/components/ui';
import { InviteActions } from '@/features/worker/InviteActions';
import { serverApi } from '@/lib/api/server';
import { getT } from '@/lib/i18n/server';

interface MyReferral {
  code: string;
  shareUrl: string;
  shareText: { hi: string; en: string };
  joined: number;
  listed: number;
}

export default async function InvitePage() {
  const [{ t, lang }, ref] = await Promise.all([getT(), serverApi<MyReferral>('/workers/me/referral')]);
  return (
    <AppShell title={t('invite.title')} back="/worker">
      <Card className="mb-4 flex flex-col items-center gap-2 py-6">
        <span className="text-sm text-muted">{t('invite.yourCode')}</span>
        <span className="text-3xl font-bold tracking-widest">{ref.code}</span>
      </Card>
      <dl className="mb-5 grid grid-cols-2 gap-2 text-center">
        <Card className="p-3"><dd className="text-2xl font-bold">{ref.joined}</dd><dt className="text-xs text-muted">{t('invite.joined')}</dt></Card>
        <Card className="p-3"><dd className="text-2xl font-bold">{ref.listed}</dd><dt className="text-xs text-muted">{t('invite.listed')}</dt></Card>
      </dl>
      <InviteActions shareUrl={ref.shareUrl} shareText={ref.shareText[lang]} />
    </AppShell>
  );
}
