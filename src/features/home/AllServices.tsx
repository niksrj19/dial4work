'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Input } from '@/components/ui';
import { ScrollBox } from '@/components/ui/ScrollBox';
import { Sheet } from '@/components/ui/Sheet';
import { useDebounce } from '@/lib/hooks/useDebounce';
import { useT } from '@/lib/i18n/client';
import { pick } from '@/lib/i18n/pick';
import { usePublic } from '@/lib/query/mine';
import { groupSkills } from '../catalog/skillGroups';
import type { Category } from '../types';

const SCROLL_AFTER = 12;

/**
 * "See all services": a button under the top 10 that opens a bottom sheet (a centred popup on
 * desktop) with search and every kind of work as ovals. The list loads only when first opened and
 * is then cached for an hour, so it never slows the home page. The phone's back button closes it.
 */
export function AllServices({ where }: { where: string }) {
  const { t } = useT();
  const [open, setOpen] = useState(false);
  const pushed = useRef(false);

  const show = useCallback(() => {
    setOpen(true);
    // An entry in history so "back" closes the sheet instead of leaving the page.
    window.history.pushState({ ...window.history.state, allServices: true }, '');
    pushed.current = true;
  }, []);
  const hide = useCallback(() => {
    setOpen(false);
    if (pushed.current) {
      pushed.current = false;
      window.history.back();
    }
  }, []);

  // Picking a service navigates away: drop the sheet without going back (that would undo the navigation).
  const picked = useCallback(() => {
    pushed.current = false;
    setOpen(false);
  }, []);

  useEffect(() => {
    const onPop = () => {
      if (pushed.current) {
        pushed.current = false;
        setOpen(false);
      }
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  return (
    <>
      <button type="button" onClick={show} className="mt-6 flex w-full items-center justify-between rounded-2xl border border-line bg-white px-4 py-3 font-semibold">
        {t('home.allServicesShort')}
        <span aria-hidden>›</span>
      </button>
      <Sheet open={open} onClose={hide} title={t('home.allTitle')}>
        {open && <AllServicesList where={where} onClose={hide} onPick={picked} />}
      </Sheet>
    </>
  );
}

function AllServicesList({ where, onClose, onPick }: { where: string; onClose: () => void; onPick: () => void }) {
  const { t, lang } = useT();
  // Loaded the first time the sheet opens, then reused for 30 minutes.
  const categories = usePublic<Category[]>('/categories', { staleTime: 30 * 60_000 });
  const [input, setInput] = useState('');
  const query = useDebounce(input, 300);
  const { groups, total, shown } = useMemo(() => groupSkills(categories.data ?? [], query, lang), [categories.data, query, lang]);

  return (
    <>
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">{t('home.allTitle')}</h2>
        <button type="button" onClick={onClose} aria-label={t('common.close')} className="-mr-2 flex h-10 w-10 items-center justify-center rounded-full text-2xl leading-none text-muted hover:bg-slate-100">
          ×
        </button>
      </div>
      <Input
        type="search"
        value={input}
        onChange={(e) => setInput(e.target.value)}
        placeholder={total ? t('home.searchAll', { n: total }) : t('onb.skillSearch')}
        aria-label={t('home.allTitle')}
        autoComplete="off"
      />
      {categories.isError ? (
        <button type="button" onClick={() => void categories.refetch()} className="self-start rounded-xl border border-line bg-white px-4 py-2 text-sm font-semibold">
          {t('common.retry')}
        </button>
      ) : !categories.data ? (
        <div className="flex flex-wrap gap-1.5" aria-busy="true">
          {Array.from({ length: 14 }, (_, i) => <span key={i} className="h-9 animate-pulse rounded-full bg-slate-100" style={{ width: `${70 + ((i * 37) % 60)}px` }} />)}
        </div>
      ) : groups.length === 0 ? (
        <p className="text-sm text-muted">{t('onb.noSkillMatch')}</p>
      ) : (
        <ScrollBox scroll={shown > SCROLL_AFTER} resetKey={query} moreLabel={t('cat.scrollMore', { n: query ? shown : total })} maxHeightClass="max-h-[min(55dvh,28rem)]">
          <div className="flex flex-col gap-3">
            {groups.map((g) => (
              <section key={g.key}>
                <h3 className="mb-1.5 text-xs text-muted">{g.label ? pick(lang, g.label) : t('cat.moreWork')}</h3>
                <ul className="flex flex-wrap gap-1.5">
                  {g.items.map((s) => (
                    <li key={s.id}>
                      <Link
                        href={`/search?skillId=${s.id}${where}`}
                        onClick={onPick}
                        className="flex h-9 items-center rounded-full border border-line bg-white px-3 text-[13px] font-semibold hover:border-brand-600"
                      >
                        {pick(lang, s)}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </ScrollBox>
      )}
    </>
  );
}
