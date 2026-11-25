'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cx } from '@/components/ui';

/** Admin section tabs; the current one is highlighted and marked aria-current. */
export function AdminTabs({ tabs }: { tabs: { href: string; label: string }[] }) {
  const path = usePathname();
  return (
    <nav aria-label="Admin" className="-mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1">
      {tabs.map((tab) => {
        const active = tab.href === '/admin' ? path === '/admin' : path.startsWith(tab.href);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? 'page' : undefined}
            className={cx('shrink-0 rounded-full border px-4 py-2 text-sm font-semibold', active ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-line bg-white')}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
