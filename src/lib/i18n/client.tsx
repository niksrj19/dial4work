'use client';

import { useRouter } from 'next/navigation';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { DictKey, dictionaries, format, Lang } from './dictionaries';

const LangContext = createContext<Lang>('hi');
const SetLangContext = createContext<(lang: Lang) => void>(() => undefined);

/**
 * Holds the language in the browser, so a switch changes every client-rendered text at once.
 * Starts from the server's value (the lang cookie) and follows it when the server sends a new one.
 */
export function LangProvider({ lang: fromServer, children }: { lang: Lang; children: React.ReactNode }) {
  const [lang, setLang] = useState<Lang>(fromServer);
  useEffect(() => setLang(fromServer), [fromServer]);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  return (
    <SetLangContext.Provider value={setLang}>
      <LangContext.Provider value={lang}>{children}</LangContext.Provider>
    </SetLangContext.Provider>
  );
}

export function useT() {
  const lang = useContext(LangContext);
  const t = useCallback(
    (key: DictKey, params?: Record<string, string | number>) => format(dictionaries[lang][key], params),
    [lang],
  );
  return useMemo(() => ({ lang, t }), [lang, t]);
}

/**
 * Switches language: every client-rendered text changes at once, the cookie remembers it, then the
 * server-rendered parts (page titles) re-render in the new language too.
 */
export function useSwitchLang() {
  const router = useRouter();
  const lang = useContext(LangContext);
  const setLang = useContext(SetLangContext);
  return useCallback(() => {
    const next = lang === 'hi' ? 'en' : 'hi';
    document.cookie = `lang=${next}; path=/; max-age=31536000; samesite=lax`;
    setLang(next);
    router.refresh();
  }, [lang, router, setLang]);
}
