'use client';

import { useRouter } from 'next/navigation';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { api } from '@/lib/api/client';
import { useDebounce } from '@/lib/hooks/useDebounce';
import { useT } from '@/lib/i18n/client';
import { pick } from '@/lib/i18n/pick';
import { SearchIcon } from '@/components/ui/icons';

interface Suggestion {
  skillId: number;
  nameEn: string;
  nameHi: string;
}

/** Search box with live suggestions (Hindi / English / Hinglish → one skill). */
export function SearchBox() {
  const { t, lang } = useT();
  const router = useRouter();
  const listId = useId();
  const [q, setQ] = useState('');
  // One request after a 300 ms pause in typing; a request still running for an older term is
  // cancelled (React Query aborts it through the AbortSignal) and the newest answer is shown.
  const term = useDebounce(q.trim(), 300);
  const suggest = useQuery({
    queryKey: ['suggest', term],
    queryFn: ({ signal }) => api<Suggestion[]>(`/skills/suggest?q=${encodeURIComponent(term)}`, { signal }),
    enabled: term.length > 0,
    staleTime: 60 * 60_000,
    placeholderData: keepPreviousData, // keep showing the last list while the next one loads
  });
  const items = q.trim() && suggest.data ? suggest.data : [];

  const go = (skillId?: number) => router.push(skillId ? `/search?skillId=${skillId}` : `/search?q=${encodeURIComponent(q.trim())}`);

  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        if (q.trim()) go(items[0]?.skillId);
      }}
      className="relative"
    >
      <label className="flex h-[52px] items-center gap-3 rounded-xl border-[1.5px] border-slate-300 bg-white px-4 shadow-[0_1px_2px_rgba(15,23,42,0.05)] focus-within:border-brand-600">
        <SearchIcon className="h-5 w-5 text-muted" />
        <span className="sr-only">{t('home.searchPlaceholder')}</span>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t('home.searchPlaceholder')}
          role="combobox"
          aria-expanded={items.length > 0}
          aria-controls={listId}
          autoComplete="off"
          className="h-full flex-1 bg-transparent text-base outline-none"
        />
      </label>
      {items.length > 0 && (
        <ul id={listId} role="listbox" className="absolute inset-x-0 top-[60px] z-10 overflow-hidden rounded-xl border border-line bg-white shadow-lg">
          {items.map((s) => (
            <li key={s.skillId} role="option" aria-selected={false}>
              <button type="button" onClick={() => go(s.skillId)} className="flex w-full items-center justify-between px-4 py-3 text-left hover:bg-brand-50">
                <span className="font-semibold">{pick(lang, s)}</span>
                <span className="text-sm text-muted">{lang === 'hi' ? s.nameEn : s.nameHi}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </form>
  );
}
