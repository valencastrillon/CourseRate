import { Languages } from "lucide-react";

import { useLanguage } from "@/lib/language-context";

export function LanguageSwitcher() {
  const { language, copy, toggleLanguage } = useLanguage();
  const label = language === "es" ? copy.language.switchToEnglish : copy.language.switchToSpanish;

  return (
    <button
      type="button"
      onClick={toggleLanguage}
      className="inline-flex h-10 min-w-10 items-center justify-center gap-2 rounded-xl border border-border bg-card px-2.5 text-xs font-semibold text-foreground transition-colors hover:border-primary/40 hover:bg-secondary"
      aria-label={label}
      title={label}
    >
      <Languages className="hidden size-4 text-primary sm:block" aria-hidden="true" />
      <span aria-hidden="true">{language.toUpperCase()}</span>
    </button>
  );
}
