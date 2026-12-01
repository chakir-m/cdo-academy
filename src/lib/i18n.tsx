import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { L10n } from '../data/types';
import { en, fr, type Dict } from './strings';
import { frContent } from '../data/fr-content';

export type Lang = 'en' | 'fr';

interface I18n {
  lang: Lang;
  setLang: (l: Lang) => void;
  /** Interface string by key, with {name} placeholders. */
  t: (key: keyof Dict, vars?: Record<string, string | number>) => string;
  /** Course content: French when available, otherwise English. */
  pick: (text: L10n) => string;
  /** Plain content string (table cells): French from the content dictionary when available. */
  pickS: (s: string) => string;
  /** True when French is selected but this content has no French version yet. */
  untranslated: (text: L10n) => boolean;
}

const Ctx = createContext<I18n | null>(null);
const KEY = 'cdo-lang';

function readLang(): Lang {
  try {
    const v = localStorage.getItem(KEY);
    if (v === 'en' || v === 'fr') return v;
  } catch { /* storage may be blocked */ }
  return 'en';
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(readLang);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    try { localStorage.setItem(KEY, l); } catch { /* ignore */ }
  }, []);

  const value = useMemo<I18n>(() => {
    const dict = lang === 'fr' ? fr : en;
    return {
      lang,
      setLang,
      t: (key, vars) => {
        let s = dict[key] ?? en[key] ?? String(key);
        if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
        return s;
      },
      pick: (text) => (lang === 'fr' ? text.fr ?? frContent[text.en] ?? text.en : text.en),
      pickS: (s) => (lang === 'fr' ? frContent[s] ?? s : s),
      untranslated: (text) => lang === 'fr' && !text.fr && !frContent[text.en],
    };
  }, [lang, setLang]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useI18n(): I18n {
  const v = useContext(Ctx);
  if (!v) throw new Error('useI18n must be used inside I18nProvider');
  return v;
}
