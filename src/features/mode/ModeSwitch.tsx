'use client';

import { useRouter } from 'next/navigation';
import { Alert, cx } from '@/components/ui';
import { SearchIcon } from '@/components/ui/icons';
import { api, authApi } from '@/lib/api/client';
import type { Role } from '@/lib/auth/roles';
import { useAction } from '@/lib/hooks/useAction';
import { useT } from '@/lib/i18n/client';
import { MODE_COOKIE, type Mode } from './mode';

const remember = (mode: Mode) => {
  document.cookie = `${MODE_COOKIE}=${mode}; path=/; max-age=${365 * 86_400}; samesite=lax`;
};

/**
 * "My work | Hire a worker" — for people who are workers. Switches the home page and the bottom
 * tabs. The first switch to hiring quietly adds the customer role (no form). Their worker
 * listing is not affected.
 */
export function ModeSwitch({ roles, current }: { roles: Role[]; current: Mode }) {
  const { t } = useT();
  const router = useRouter();
  const go = useAction(async (to: Mode) => {
    if (to === current) return;
    if (to === 'customer' && !roles.includes('customer')) {
      await api('/me/roles', { method: 'POST', body: { role: 'customer' } });
      await authApi('/refresh'); // new token carries the customer role
    }
    remember(to);
    router.push(to === 'worker' ? '/worker' : '/');
    router.refresh();
  });

  const option = (mode: Mode, label: string, icon: React.ReactNode) => (
    <button
      type="button"
      role="radio"
      aria-checked={current === mode}
      disabled={go.pending}
      onClick={() => go.run(mode)}
      className={cx(
        'flex h-10 flex-1 items-center justify-center gap-2 rounded-lg text-[13.5px] transition-colors',
        current === mode ? 'bg-white font-semibold text-ink shadow-[0_1px_2px_rgba(15,23,42,0.12)]' : 'font-medium text-slate-600 hover:text-ink',
      )}
    >
      {icon}
      {label}
    </button>
  );

  return (
    <div className="flex flex-col gap-2">
      <div role="radiogroup" aria-label={t('mode.label')} className="flex gap-1 rounded-[10px] bg-slate-200 p-1">
        {option('worker', t('mode.work'), <ToolIcon />)}
        {option('customer', t('mode.hire'), <SearchIcon className="h-4 w-4" />)}
      </div>
      {go.error && <Alert>{go.error}</Alert>}
    </div>
  );
}

function ToolIcon() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
      <path d="M7 10h3V7L6.5 3.5a6 6 0 0 1 8 8l6 6a2 2 0 0 1-3 3l-6-6a6 6 0 0 1-8-8L7 10" />
    </svg>
  );
}
