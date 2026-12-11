"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import {
  DEFAULT_LOCALE,
  t,
  writeLocaleChoice,
  type DictKey,
  type Locale,
} from "@/lib/i18n";

interface LanguageValue {
  locale: Locale;
  /** The dictionary lookup bound to the current locale. */
  t: (key: DictKey, vars?: Record<string, string | number>) => string;
  setLocale: (locale: Locale) => void;
}

const LanguageContext = createContext<LanguageValue>({
  locale: DEFAULT_LOCALE,
  t: (key, vars) => t(DEFAULT_LOCALE, key, vars),
  setLocale: () => {},
});

/**
 * The language, held once at the root and shared by every client component
 * underneath it. The server seeds it with the locale it rendered (`initialLocale`,
 * read from the cookie), so the first paint and the hydrated state agree.
 *
 * Changing it writes the choice (cookie + localStorage) and refreshes the
 * route: the server components re-render in the new language, so the whole
 * page — server and client parts alike — moves together, with no reload and
 * no flash. The local state is updated first so client components respond
 * immediately, and re-synced from the server render if it ever disagrees.
 */
export function LanguageProvider({
  initialLocale,
  children,
}: {
  initialLocale: Locale;
  children: ReactNode;
}) {
  const router = useRouter();
  const [locale, setLocaleState] = useState<Locale>(initialLocale);

  // If the server's locale changes under us — the cookie was switched in
  // another tab and the route refreshed — take the server's value. Adjusting
  // state during render is the supported pattern for a prop change; it keeps
  // the first paint and the hydrated state in agreement without an effect.
  const [prevInitialLocale, setPrevInitialLocale] =
    useState<Locale>(initialLocale);
  if (prevInitialLocale !== initialLocale) {
    setPrevInitialLocale(initialLocale);
    setLocaleState(initialLocale);
  }

  const setLocale = useCallback(
    (next: Locale) => {
      setLocaleState(next);
      writeLocaleChoice(next);
      router.refresh();
    },
    [router],
  );

  const value = useMemo<LanguageValue>(
    () => ({
      locale,
      t: (key, vars) => t(locale, key, vars),
      setLocale,
    }),
    [locale, setLocale],
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

/**
 * The current language, for client components. Outside a provider (tests, a
 * component rendered on its own) it falls back to the English dictionary
 * rather than throwing, so a missing wrapper is a wrong language, not a crash.
 */
export function useLanguage(): LanguageValue {
  return useContext(LanguageContext);
}
