'use client';

import { modeFor, type Mode } from '@/features/mode/mode';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { Role } from '@/lib/auth/roles';
import { isStaff } from '@/lib/auth/roles';
import type { DictKey } from '@/lib/i18n/dictionaries';
import { useT } from '@/lib/i18n/client';
import { ChartIcon, HomeIcon, ListIcon, StarIcon, UserIcon } from '../ui/icons';

interface Item {
  href: string;
  label: DictKey;
  icon: React.ComponentType<{ className?: string }>;
}

/**
 * Tabs depend on the role and the mode: customers (and workers hiring) get 3 tabs, workers 4,
 * staff see Admin.
 */
function itemsFor(roles: Role[] | null, mode: Mode): Item[] {
  if (roles && roles.includes('worker') && mode === 'worker') {
    return [
      { href: '/worker', label: 'nav.home', icon: HomeIcon },
      { href: '/worker/leads', label: 'nav.leads', icon: ListIcon },
      { href: '/worker/reviews', label: 'nav.profile', icon: StarIcon },
      { href: '/account', label: 'nav.account', icon: UserIcon },
    ];
  }
  const items: Item[] = [
    { href: '/', label: 'nav.home', icon: HomeIcon },
    { href: roles ? '/contacts' : '/login?next=/contacts', label: 'nav.contacts', icon: ListIcon },
    { href: roles ? '/account' : '/login', label: 'nav.account', icon: UserIcon },
  ];
  if (roles && isStaff(roles)) items.push({ href: '/admin', label: 'nav.admin', icon: ChartIcon });
  return items;
}

export function BottomNav({ roles, savedMode }: { roles: Role[] | null; savedMode?: string }) {
  const pathname = usePathname();
  const { t } = useT();
  const items = itemsFor(roles, modeFor(roles, savedMode, pathname));
  const isActive = (href: string) => {
    const path = href.split('?')[0];
    return path === '/' || path === '/worker' ? pathname === path : pathname.startsWith(path);
  };
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
      <ul className="mx-auto grid max-w-3xl" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
        {items.map(({ href, label, icon: Icon }) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={isActive(href) ? 'page' : undefined}
              className={`flex flex-col items-center gap-1 pb-2.5 pt-2 text-[11.5px] ${isActive(href) ? 'font-semibold text-brand-600' : 'font-medium text-slate-500'}`}
            >
              <Icon className="h-6 w-6" />
              {t(label)}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Same items as a top navigation row on tablets/desktop. */
export function SideLinks({ roles, wide, savedMode }: { roles: Role[] | null; wide?: boolean; savedMode?: string }) {
  const { t } = useT();
  const pathname = usePathname();
  const mode = modeFor(roles, savedMode, pathname);
  return (
    <nav aria-label="Main" className={`mx-auto hidden ${wide ? 'max-w-7xl' : 'max-w-3xl'} gap-2 px-4 pt-3 md:flex`}>
      {itemsFor(roles, mode).map(({ href, label }) => {
        const active = href.split('?')[0] === pathname;
        return (
          <Link key={href} href={href} className={`rounded-lg px-4 py-2 text-sm ${active ? 'bg-brand-600 font-semibold text-white' : 'border border-line bg-white font-medium text-slate-700 hover:bg-slate-50'}`}>
            {t(label)}
          </Link>
        );
      })}
    </nav>
  );
}
