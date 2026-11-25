'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useSwitchLang, useT } from '@/lib/i18n/client';
import { BackIcon } from '../ui/icons';

/** Header with optional back button, title and the always-visible language toggle (अ/A). */
export function TopBar({ title, back, right, wide }: { title?: string; back?: string | true; right?: React.ReactNode; wide?: boolean }) {
  const router = useRouter();
  const switchLang = useSwitchLang();
  const { t } = useT();
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-white/95 backdrop-blur">
      <div className={`mx-auto flex h-16 ${wide ? 'max-w-7xl' : 'max-w-3xl'} items-center gap-3 px-4`}>
        {back &&
          (back === true ? (
            <button type="button" onClick={() => router.back()} aria-label={t('common.back')} className="flex h-11 w-11 items-center justify-center rounded-full border border-stone-300">
              <BackIcon />
            </button>
          ) : (
            <Link href={back} aria-label={t('common.back')} className="flex h-11 w-11 items-center justify-center rounded-full border border-stone-300">
              <BackIcon />
            </Link>
          ))}
        {title ? (
          <h1 className="flex-1 truncate text-lg font-bold">{title}</h1>
        ) : (
          <Link href="/" className="flex-1 text-lg font-bold text-brand-700">
            {t('app.name')}
          </Link>
        )}
        {right}
        <button
          type="button"
          onClick={switchLang}
          aria-label={`Language: ${t('lang.switch')}`}
          className="h-11 min-w-11 rounded-full border border-stone-300 px-3 text-sm font-semibold"
        >
          {t('lang.switch')}
        </button>
      </div>
    </header>
  );
}
