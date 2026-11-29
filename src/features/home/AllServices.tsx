'use client';

import Link from 'next/link';
import { useState } from 'react';
import { api } from '@/lib/api/client';
import { useT } from '@/lib/i18n/client';
import { pick } from '@/lib/i18n/pick';
import type { Category } from '../types';
import { TilesSkeleton } from './Tiles';

/**
 * "See all services": collapsed, and only loaded when opened — so it never slows the home page.
 * Shown by category so a long list stays easy to scan.
 */
export function AllServices({ where }: { where: string }) {
  const { t, lang } = useT();
  const [categories, setCategories] = useState<Category[] | null>(null);
  const [error, setError] = useState(false);
  const load = () => {
    if (categories) return;
    setError(false);
    api<Category[]>('/categories').then(setCategories).catch(() => setError(true));
  };

  return (
    <details className="group mt-6" onToggle={(e) => (e.currentTarget as HTMLDetailsElement).open && load()}>
      <summary className="flex cursor-pointer list-none items-center justify-between rounded-2xl border border-line bg-white px-4 py-3 font-semibold">
        {t('home.allServicesShort')}
        <span aria-hidden className="transition-transform group-open:rotate-180">⌄</span>
      </summary>
      <div className="mt-3 flex flex-col gap-5">
        {error && (
          <button type="button" onClick={load} className="self-start rounded-xl border border-line bg-white px-4 py-2 text-sm font-semibold">
            {t('common.retry')}
          </button>
        )}
        {!categories && !error && <TilesSkeleton count={6} />}
        {categories?.filter((c) => c.skills.length > 0).map((c) => (
          <section key={c.id}>
            <h3 className="mb-2 text-sm font-semibold text-muted">{pick(lang, c)}</h3>
            <ul className="flex flex-wrap gap-2">
              {c.skills.map((s) => (
                <li key={s.id}>
                  <Link href={`/search?skillId=${s.id}${where}`} className="flex h-11 items-center rounded-full border border-line bg-white px-4 text-sm font-semibold hover:border-brand-600">
                    {pick(lang, s)}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </details>
  );
}
