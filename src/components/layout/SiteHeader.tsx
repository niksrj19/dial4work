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
      <div className={`mx-auto flex h-14 ${wide ? 'max-w-7xl' : 'max-w-3xl'} items-center gap-3 px-4`}>
        <Link href="/" className="flex flex-1 items-center gap-2 text-[17px] font-bold tracking-tight text-ink">
          <span aria-hidden className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-600">
            <svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
              <path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z" />
            </svg>
          </span>
          {t('app.name')}
        </Link>
        <button
          type="button"
          onClick={switchLang}
          aria-label={`Language: ${t('lang.switch')}`}
          className="h-10 min-w-11 rounded-lg border border-slate-300 bg-white px-3 text-[13px] font-medium text-slate-700 hover:bg-slate-50"
        >
          {t('lang.switch')}
        </button>
      </div>
    </header>
  );
}
