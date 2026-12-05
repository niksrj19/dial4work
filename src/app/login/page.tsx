import { AppShell } from '@/components/layout/AppShell';
import { Alert } from '@/components/ui';
import { GoogleButton } from '@/features/auth/GoogleButton';
import { LoginForm } from '@/features/auth/LoginForm';
import { LegalLinks } from '@/features/legal/LegalLinks';
import { getT } from '@/lib/i18n/server';

export const metadata = { title: 'Login' };

/** Sign-in is Google only. Phone OTP login exists for local testing behind NEXT_PUBLIC_PHONE_LOGIN (the API must allow it too). */
const DEV_PHONE_LOGIN = process.env.NEXT_PUBLIC_PHONE_LOGIN === 'true';
const GOOGLE_READY = !!process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; ended?: string }> }) {
  const [{ next, ended }, { t }] = await Promise.all([searchParams, getT()]);
  return (
    <AppShell back="/" nav={false}>
      <div className="mx-auto flex max-w-md flex-col gap-2">
        {ended === '1' && <Alert tone="info">{t('login.ended')}</Alert>}
        <h1 className="text-2xl font-bold">{t('login.google.title')}</h1>
        <p className="mb-6 text-muted">{t('login.google.subtitle')}</p>
        {GOOGLE_READY ? <GoogleButton next={next} divider={false} /> : <Alert tone="info">{t('login.notConfigured')}</Alert>}

        {DEV_PHONE_LOGIN && (
          <details className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-4">
            <summary className="cursor-pointer text-sm font-semibold text-muted">{t('login.devPhone')}</summary>
            <div className="mt-4">
              <LoginForm next={next} />
            </div>
          </details>
        )}
        <p className="mt-6 text-center text-xs text-muted">{t('login.agree')}</p>
        <LegalLinks labels={{ privacy: t('legal.privacy'), terms: t('legal.terms'), deleteAccount: t('legal.deleteAccount') }} />
      </div>
    </AppShell>
  );
}
