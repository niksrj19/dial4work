import { describe, expect, it } from 'vitest';
import { dictionaries, format } from '@/lib/i18n/dictionaries';
import { pick } from '@/lib/i18n/pick';

describe('dictionaries', () => {
  it('Hindi and English have exactly the same keys', () => {
    expect(Object.keys(dictionaries.hi).sort()).toEqual(Object.keys(dictionaries.en).sort());
  });

  it('every placeholder exists in both languages', () => {
    const ph = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join();
    for (const key of Object.keys(dictionaries.en) as (keyof typeof dictionaries.en)[]) {
      expect(ph(dictionaries.hi[key]), key).toBe(ph(dictionaries.en[key]));
    }
  });
});

describe('format / pick', () => {
  it('fills placeholders', () => {
    expect(format('{n} workers found', { n: 3 })).toBe('3 workers found');
  });

  it('picks the right language and falls back to the other', () => {
    expect(pick('hi', { nameEn: 'Plumber', nameHi: 'प्लंबर' })).toBe('प्लंबर');
    expect(pick('en', { nameEn: 'Plumber', nameHi: 'प्लंबर' })).toBe('Plumber');
    expect(pick('hi', { areaEn: 'Vaishali Nagar', areaHi: '' }, 'area')).toBe('Vaishali Nagar');
  });
});
