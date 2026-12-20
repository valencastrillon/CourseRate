import { createContext, useContext } from "react";

import { translations, type Language } from "@/lib/translations";

export interface LanguageContextValue {
  language: Language;
  copy: (typeof translations)["es"];
  setLanguage: (language: Language) => void;
  toggleLanguage: () => void;
}

export const LanguageContext = createContext<LanguageContextValue | null>(null);

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage debe usarse dentro de LanguageProvider");
  }
  return context;
}
