import { createContext, useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { de } from "./de";
import { en, type Messages } from "./en";

export type Language = "en" | "de";

const dictionaries: Record<Language, Messages> = { en, de };

export interface I18nValue {
  language: Language;
  t: Messages;
  setLanguage: (language: Language) => void;
}

export const I18nContext = createContext<I18nValue | undefined>(undefined);

/**
 * Before login: the browser language (German if it starts with "de"), otherwise English.
 * After login the saved choice comes from the server (see LanguageSwitcher); nothing is kept in the browser.
 */
function initialLanguage(): Language {
  return navigator.language?.toLowerCase().startsWith("de") ? "de" : "en";
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(initialLanguage);

  const setLanguage = useCallback((next: Language) => {
    setLanguageState(next);
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const value = useMemo<I18nValue>(
    () => ({ language, t: dictionaries[language], setLanguage }),
    [language, setLanguage],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}
