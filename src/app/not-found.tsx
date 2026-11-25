import { AppShell } from '@/components/layout/AppShell';
import { ButtonLink, EmptyState } from '@/components/ui';
import { getT } from '@/lib/i18n/server';

export default async function NotFound() {
  const { t } = await getT();
  return (
    <AppShell>
      <EmptyState title="404" action={<ButtonLink href="/">{t('nav.home')}</ButtonLink>} />
    </AppShell>
  );
}
