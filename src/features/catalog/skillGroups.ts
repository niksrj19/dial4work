import type { Lang } from '@/lib/i18n/dictionaries';
import type { Category } from '../types';

export interface SkillItem {
  id: number;
  nameEn: string;
  nameHi: string;
  categoryId: number;
}
export interface SkillGroup {
  /** Category id, or "more" for the shared group of one-skill categories. */
  key: string;
  /** null = the shared "More work" group (the caller supplies the translated label). */
  label: { nameEn: string; nameHi: string } | null;
  items: SkillItem[];
}

export const normSearch = (s: string) => s.toLowerCase().normalize('NFKC').trim();

/**
 * Skills grouped for an oval list. A category with several kinds of work keeps its own small
 * label; categories with just one (Painter → Painter) are pooled into one "More work" group, so a
 * heading never takes a whole row for a single oval. The search matches skill or category names,
 * Hindi or English.
 */
export function groupSkills(categories: Category[], query: string, lang: Lang): { groups: SkillGroup[]; total: number; shown: number } {
  const q = normSearch(query);
  const name = (x: { nameEn: string; nameHi: string }) => (lang === 'hi' ? x.nameHi : x.nameEn);
  const groups: SkillGroup[] = [];
  const singles: SkillItem[] = [];
  let total = 0;
  let shown = 0;
  for (const c of categories) {
    const skills = c.skills ?? [];
    total += skills.length;
    const catHit = q !== '' && [c.nameEn, c.nameHi].some((n) => normSearch(n).includes(q));
    const items = skills
      .filter((s) => !q || catHit || [s.nameEn, s.nameHi].some((n) => normSearch(n).includes(q)))
      .map((s) => ({ id: s.id, nameEn: s.nameEn, nameHi: s.nameHi, categoryId: c.id }));
    if (items.length === 0) continue;
    shown += items.length;
    if (skills.length === 1) singles.push(...items);
    else groups.push({ key: String(c.id), label: { nameEn: c.nameEn, nameHi: c.nameHi }, items });
  }
  if (singles.length) {
    singles.sort((a, b) => name(a).localeCompare(name(b), lang === 'hi' ? 'hi' : 'en'));
    // Pooled single kinds of work first: usually the most common trades (painter, electrician…).
    groups.unshift({ key: 'more', label: null, items: singles });
  }
  return { groups, total, shown };
}
