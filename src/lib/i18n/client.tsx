'use client';

import { useRouter } from 'next/navigation';
import { createContext, useCallback, useContext, useMemo } from 'react';
import { DictKey, dictionaries, format, Lang } from './dictionaries';

const LangContext = createContext<Lang>('hi');

export function LangProvider({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  return <LangContext.Provider value={lang}>{children}</LangContext.Provider>;
}

export function useT() {
  const lang = useContext(LangContext);
  const t = useCallback(
    (key: DictKey, params?: Record<string, string | number>) => format(dictionaries[lang][key], params),
    [lang],
  );
  return useMemo(() => ({ lang, t }), [lang, t]);
}

/** Switches language: plain (non-httpOnly) cookie, then re-render server components. */
export function useSwitchLang() {
  const router = useRouter();
  const lang = useContext(LangContext);
  return useCallback(() => {
    const next = lang === 'hi' ? 'en' : 'hi';
    document.cookie = `lang=${next}; path=/; max-age=31536000; samesite=lax`;
    router.refresh();
  }, [lang, router]);
}
