'use client';

import { useMemo, useState } from 'react';
import { Input, cx } from '@/components/ui';
import { ScrollBox } from '@/components/ui/ScrollBox';
import { useDebounce } from '@/lib/hooks/useDebounce';
import { useT } from '@/lib/i18n/client';
import { pick } from '@/lib/i18n/pick';
import { groupSkills } from '../catalog/skillGroups';
import type { Category } from '../types';

export const MAX_SKILLS = 10;
/** Longer lists than this scroll inside their own box. */
const SCROLL_AFTER = 12;

/**
 * Pick 1–10 kinds of work. What's picked sits in a small tray at the top as ovals with an ×;
 * below, every kind of work is a compact "+" oval. Long lists scroll in their own box so the
 * tray and search stay in view. Search: Hindi or English, skill or category name.
 */
export function SkillPicker({ categories, value, onChange }: { categories: Category[]; value: number[]; onChange: (ids: number[]) => void }) {
  const { t, lang } = useT();
  const [input, setInput] = useState('');
  const query = useDebounce(input, 300);

  const byId = useMemo(() => new Map(categories.flatMap((c) => (c.skills ?? []).map((s) => [s.id, s] as const))), [categories]);
  const { groups, total, shown } = useMemo(() => groupSkills(categories, query, lang), [categories, query, lang]);

  const full = value.length >= MAX_SKILLS;
  const toggle = (id: number) => {
    if (value.includes(id)) onChange(value.filter((x) => x !== id));
    else if (!full) onChange([...value, id]);
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Picked work, removable */}
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white/60 p-3" aria-live="polite">
        <div className="mb-2 flex items-center justify-between text-xs text-muted">
          <span>{t('onb.yourWork')}</span>
          <span className="font-semibold">{t('onb.countOf', { n: value.length, max: MAX_SKILLS })}</span>
        </div>
        {value.length === 0 ? (
          <p className="text-sm text-muted">{t('onb.pickAtLeastOne')}</p>
        ) : (
          <ul className="flex flex-wrap gap-1.5">
            {value.map((id) => {
              const s = byId.get(id);
              if (!s) return null;
              return (
                <li key={id}>
                  <button
                    type="button"
                    onClick={() => toggle(id)}
                    className="flex h-8 items-center gap-1 rounded-full border border-brand-600 bg-brand-50 pl-3 pr-2 text-[13px] font-semibold text-brand-700"
                    aria-label={`${t('onb.remove')} ${pick(lang, s)}`}
                  >
                    {pick(lang, s)}
                    <span aria-hidden className="text-base leading-none">×</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        {full && <p className="mt-2 text-xs text-amber-700">{t('onb.maxSkills', { max: MAX_SKILLS })}</p>}
      </div>

      <Input
        type="search"
        value={input}
        onChange={(e) => setInput(e.target.value)}
        placeholder={t('onb.skillSearch')}
        aria-label={t('onb.skillSearch')}
        autoComplete="off"
      />

      {groups.length === 0 ? (
        <p className="text-sm text-muted">{t('onb.noSkillMatch')}</p>
      ) : (
        <ScrollBox scroll={shown > SCROLL_AFTER} resetKey={query} moreLabel={t('cat.scrollMore', { n: query ? shown : total })}>
          <div className="flex flex-col gap-3">
            {groups.map((g) => (
              <div key={g.key}>
                <p className="mb-1.5 text-xs text-muted">{g.label ? pick(lang, g.label) : t('cat.moreWork')}</p>
                <div className="flex flex-wrap gap-1.5">
                  {g.items.map((s) => {
                    const on = value.includes(s.id);
                    return (
                      <button
                        key={s.id}
                        type="button"
                        aria-pressed={on}
                        disabled={!on && full}
                        onClick={() => toggle(s.id)}
                        className={cx(
                          'flex h-9 items-center gap-1 rounded-full border px-3 text-[13px] font-semibold transition-colors disabled:opacity-40',
                          on ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-line bg-white hover:border-slate-400',
                        )}
                      >
                        <span aria-hidden className="text-base leading-none">{on ? '✓' : '+'}</span>
                        {pick(lang, s)}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </ScrollBox>
      )}
    </div>
  );
}
