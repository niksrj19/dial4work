'use client';

import { useT } from '@/lib/i18n/client';
import { Card } from './index';

/** A list or page that failed to load: the reason, and "Try again". */
export function QueryError({ error, retry }: { error: unknown; retry: () => void }) {
  const { t } = useT();
  return (
    <Card>
      <p className="mb-3">{error instanceof Error ? error.message : String(error)}</p>
      <button className="font-semibold text-brand-700 underline" onClick={retry}>{t('common.retry')}</button>
    </Card>
  );
}
