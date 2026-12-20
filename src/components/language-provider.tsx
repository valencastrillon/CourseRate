import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";

import { LanguageContext } from "@/lib/language-context";
import { translations, type Language } from "@/lib/translations";

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>("es");

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const toggleLanguage = useCallback(() => {
    setLanguage((current) => (current === "es" ? "en" : "es"));
  }, []);

  const value = useMemo(
    () => ({ language, copy: translations[language], setLanguage, toggleLanguage }),
    [language, toggleLanguage],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}
