'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useT } from '@/lib/i18n/client';
import { BackIcon } from '../ui/icons';

/** A page's own title row, under the app header: optional back button and the page title. */
export function PageHeading({ title, back }: { title?: string; back?: string | true }) {
  const router = useRouter();
  const { t } = useT();
  if (!title && !back) return null;
  const cls = 'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-white text-slate-700 hover:bg-slate-50';
  return (
    <div className="mb-4 flex items-center gap-3">
      {back &&
        (back === true ? (
          <button type="button" onClick={() => router.back()} aria-label={t('common.back')} className={cls}>
            <BackIcon />
          </button>
        ) : (
          <Link href={back} aria-label={t('common.back')} className={cls}>
            <BackIcon />
          </Link>
        ))}
      {title && <h1 className="min-w-0 flex-1 truncate text-xl font-bold tracking-tight">{title}</h1>}
    </div>
  );
}
