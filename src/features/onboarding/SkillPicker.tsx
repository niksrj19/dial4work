'use client';

import { useMemo, useState } from 'react';
import { Input, cx } from '@/components/ui';
import { CheckIcon } from '@/components/ui/icons';
import { useT } from '@/lib/i18n/client';
import { pick } from '@/lib/i18n/pick';
import type { Category } from '../types';

export const MAX_SKILLS = 10;

interface SkillOption {
  id: number;
  nameEn: string;
  nameHi: string;
  category: Category;
}

const norm = (s: string) => s.toLowerCase().normalize('NFKC').trim();

/**
 * Pick 1–10 kinds of work. A search box narrows a long list (Hindi or English, skill or category
 * name); picked items sit above the list as chips with an × so a wrong tap is easy to undo.
 */
export function SkillPicker({ categories, value, onChange }: { categories: Category[]; value: number[]; onChange: (ids: number[]) => void }) {
  const { t, lang } = useT();
  const [query, setQuery] = useState('');

  const options = useMemo<SkillOption[]>(
    () => categories.flatMap((c) => (c.skills ?? []).map((s) => ({ id: s.id, nameEn: s.nameEn, nameHi: s.nameHi, category: c }))),
    [categories],
  );
  const byId = useMemo(() => new Map(options.map((o) => [o.id, o])), [options]);

  const q = norm(query);
  const matches = q
    ? options.filter((o) => [o.nameEn, o.nameHi, o.category.nameEn, o.category.nameHi].some((n) => norm(n).includes(q)))
    : options;
  // Group what is shown under its category so a long list stays scannable.
  const groups = categories
    .map((c) => ({ category: c, items: matches.filter((o) => o.category.id === c.id) }))
    .filter((g) => g.items.length > 0);

  const full = value.length >= MAX_SKILLS;
  const toggle = (id: number) => {
    if (value.includes(id)) onChange(value.filter((x) => x !== id));
    else if (!full) onChange([...value, id]);
  };

  return (
    <div className="flex flex-col gap-4">
      <Input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={t('onb.skillSearch')}
        aria-label={t('onb.skillSearch')}
        autoComplete="off"
      />

      {/* What's picked, removable */}
      <div className="flex flex-col gap-2" aria-live="polite">
        <p className="text-sm font-semibold">
          {t('onb.selectedOf', { n: value.length, max: MAX_SKILLS })}
        </p>
        {value.length === 0 ? (
          <p className="text-sm text-muted">{t('onb.pickAtLeastOne')}</p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {value.map((id) => {
              const o = byId.get(id);
              if (!o) return null;
              return (
                <li key={id}>
                  <button
                    type="button"
                    onClick={() => toggle(id)}
                    className="flex h-10 items-center gap-2 rounded-full bg-brand-600 pl-4 pr-3 text-sm font-semibold text-white"
                    aria-label={`${t('onb.remove')} ${pick(lang, o)}`}
                  >
                    {pick(lang, o)}
                    <span aria-hidden className="text-lg leading-none">×</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        {full && <p className="text-sm text-amber-700">{t('onb.maxSkills', { max: MAX_SKILLS })}</p>}
      </div>

      {/* The list */}
      {groups.length === 0 ? (
        <p className="text-sm text-muted">{t('onb.noSkillMatch')}</p>
      ) : (
        <div className="flex max-h-[45vh] flex-col gap-4 overflow-y-auto rounded-2xl border border-line bg-white p-3">
          {groups.map(({ category, items }) => (
            <div key={category.id} className="flex flex-col gap-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">{pick(lang, category)}</p>
              <div className="flex flex-wrap gap-2">
                {items.map((o) => {
                  const on = value.includes(o.id);
                  return (
                    <button
                      key={o.id}
                      type="button"
                      aria-pressed={on}
                      disabled={!on && full}
                      onClick={() => toggle(o.id)}
                      className={cx(
                        'flex h-11 items-center gap-1.5 rounded-full border px-4 text-sm font-semibold transition-colors disabled:opacity-40',
                        on ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-line bg-white',
                      )}
                    >
                      {on && <CheckIcon className="h-4 w-4" />}
                      {pick(lang, o)}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
