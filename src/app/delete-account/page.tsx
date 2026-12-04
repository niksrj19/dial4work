import { AppShell } from '@/components/layout/AppShell';
import { Alert, ButtonLink } from '@/components/ui';
import { DeleteAccountButton } from '@/features/account/DeleteAccount';
import { LEGAL } from '@/features/legal/content';
import { LegalLinks } from '@/features/legal/LegalLinks';
import { getSession } from '@/lib/api/server';
import { isStaff } from '@/lib/auth/roles';
import { getT } from '@/lib/i18n/server';

export const metadata = { title: 'Delete your account' };

/**
 * Public page the Play Store links to: how to delete a dial4work account, what goes and what stays.
 * Signed-in people can delete right here; others are asked to sign in first.
 */
export default async function DeleteAccountPage({ searchParams }: { searchParams: Promise<{ done?: string }> }) {
  const [{ done }, { t }, session] = await Promise.all([searchParams, getT(), getSession()]);
  return (
    <AppShell back="/" nav={false}>
      <div className="mx-auto flex max-w-2xl flex-col gap-4">
        <h1 className="text-2xl font-bold">{t('del.pageTitle')}</h1>
        {done === '1' ? (
          <Alert tone="success">{t('del.done')}</Alert>
        ) : (
          <>
            <p className="leading-relaxed">{t('del.pageIntro')}</p>
            <ul className="list-disc space-y-2 pl-5 leading-relaxed">
              <li>{t('del.removed')}</li>
              <li>{t('del.kept')}</li>
              <li>{t('del.backups')}</li>
              <li>{t('del.fresh')}</li>
            </ul>
            <h2 className="mt-2 text-lg font-semibold">{t('del.howTitle')}</h2>
            <ol className="list-decimal space-y-2 pl-5 leading-relaxed">
              <li>{t('del.howApp')}</li>
              <li>{t('del.howEmail', { email: LEGAL.email })}</li>
            </ol>
            {!session ? (
              <ButtonLink href="/login?next=/delete-account" variant="secondary">{t('del.signIn')}</ButtonLink>
            ) : isStaff(session.roles) ? (
              <Alert tone="info">{t('del.staff')}</Alert>
            ) : (
              <DeleteAccountButton />
            )}
          </>
        )}
        <LegalLinks labels={{ privacy: t('legal.privacy'), terms: t('legal.terms'), deleteAccount: t('legal.deleteAccount') }} />
      </div>
    </AppShell>
  );
}
