'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSwitchLang, useT } from '@/lib/i18n/client';

/**
 * The one header for the whole app: logo on the left, हिंदी / English on the right.
 * Lives in the root layout, so it is drawn once and stays put while you move between pages —
 * pages never re-render it. Page titles and back buttons sit in each page (PageHeading).
 */
export function SiteHeader() {
  const { t } = useT();
  const switchLang = useSwitchLang();
  const wide = usePathname().startsWith('/admin');
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-white/95 backdrop-blur">
      <div className={`mx-auto flex h-16 ${wide ? 'max-w-7xl' : 'max-w-3xl'} items-center gap-3 px-4`}>
        <Link href="/" className="flex-1 text-lg font-bold text-brand-700">
          {t('app.name')}
        </Link>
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
