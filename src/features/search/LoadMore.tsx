'use client';

import { useState } from 'react';
import { Alert, Button } from '@/components/ui';
import { api } from '@/lib/api/client';
import { useAction } from '@/lib/hooks/useAction';
import { useT } from '@/lib/i18n/client';
import type { SearchItem, SearchResult } from '../types';
import { WorkerCard } from './WorkerCard';

/**
 * Appends the next pages of search results under the server-rendered first page.
 * Same filters and order as the first page; asks the API for `offset` onwards.
 */
export function LoadMore({ query, firstCount, total, pageSize, profileQs }: { query: Record<string, string>; firstCount: number; total: number; pageSize: number; profileQs: string }) {
  const { t, lang } = useT();
  const [items, setItems] = useState<SearchItem[]>([]);
  const shown = firstCount + items.length;

  const more = useAction(async () => {
    const qs = new URLSearchParams({ ...query, limit: String(pageSize), offset: String(shown) });
    const res = await api<SearchResult>(`/search/workers?${qs}`);
    setItems((cur) => {
      const seen = new Set(cur.map((w) => w.id));
      return [...cur, ...res.items.filter((w) => !seen.has(w.id))];
    });
  });

  return (
    <>
      {items.length > 0 && (
        <ul className="mt-3 flex flex-col gap-3">
          {items.map((w) => (
            <WorkerCard key={w.id} w={w} href={`/workers/${w.id}?${profileQs}`} lang={lang} t={t} />
          ))}
        </ul>
      )}
      <div className="mt-4 flex flex-col items-center gap-2">
        <p className="text-sm text-muted" aria-live="polite">{t('search.showing', { shown: Math.min(shown, total), total })}</p>
        {more.error && <Alert>{more.error}</Alert>}
        {shown < total && (
          <Button variant="secondary" disabled={more.pending} onClick={() => more.run()}>
            {more.pending ? '…' : t('search.showMore')}
          </Button>
        )}
      </div>
    </>
  );
}
