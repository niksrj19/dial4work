'use client';

import { Button } from '@/components/ui';
import { useT } from '@/lib/i18n/client';

/** Any server error on a page (API down, unexpected 500) lands here instead of a blank screen. */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const { t } = useT();
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="text-lg font-semibold">{error.message && error.message.length < 120 ? error.message : t('common.retry')}</p>
      <Button onClick={reset}>{t('common.retry')}</Button>
    </main>
  );
}
