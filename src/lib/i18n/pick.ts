import type { Lang } from './dictionaries';

/** API objects carry both languages (nameEn/nameHi, areaEn/areaHi...). Pick the right one. */
export function pick(lang: Lang, obj: object | null | undefined, field = 'name'): string {
  if (!obj) return '';
  const o = obj as Record<string, unknown>;
  const hi = o[`${field}Hi`];
  const en = o[`${field}En`];
  return String((lang === 'hi' ? hi || en : en || hi) ?? '');
}
