"use client";

import { useLanguage } from "@/components/language-provider";
import { LOCALES, type Locale } from "@/lib/i18n";

/**
 * The language switcher: a small EN | ID segmented control in the header's
 * voice — hairline border, sharp corners, moss-green active state. One tap
 * moves the whole app; the choice is remembered on this device.
 */
export function LanguageToggle() {
  const { locale, setLocale, t } = useLanguage();

  return (
    <div
      role="group"
      aria-label={t("nav.language")}
      className="flex shrink-0 items-center rounded-md border border-zinc-300 dark:border-zinc-700"
    >
      {LOCALES.map((option: Locale) => {
        const active = option === locale;
        return (
          <button
            key={option}
            type="button"
            onClick={() => setLocale(option)}
            aria-pressed={active}
            aria-label={option === "en" ? "English" : "Bahasa Indonesia"}
            className={
              active
                ? "rounded-[5px] bg-accent px-2 py-1 text-[11px] font-medium uppercase tracking-widest text-white dark:text-zinc-950"
                : "rounded-[5px] px-2 py-1 text-[11px] uppercase tracking-widest text-zinc-500 transition-colors hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
            }
          >
            {option === "en" ? "EN" : "ID"}
          </button>
        );
      })}
    </div>
  );
}
