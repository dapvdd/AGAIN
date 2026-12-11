/**
 * The request's language, for server components.
 *
 * The cookie the toggle writes wins; without it, the first visit follows the
 * browser's Accept-Language header (Indonesian when it starts with "id").
 * Server components call this and render in the right language on the first
 * paint — there is no client-side swap and no flash of English.
 *
 * The locale is a display preference, never a security decision, so when
 * there is no request scope to read from — unit tests calling a Server
 * Action directly, a background job — this falls back to the default
 * instead of failing the caller. `cookies()` throws outside a request
 * scope; that is not a reason to break a save.
 *
 * This module imports next/headers, so only server components (and Server
 * Actions) may import it. Client components get their locale from the
 * LanguageProvider instead.
 */
import { cookies, headers } from "next/headers";
import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE,
  detectLocale,
  parseLocale,
  type Locale,
} from "@/lib/i18n";

export async function getLocale(): Promise<Locale> {
  try {
    const store = await cookies();
    const stored = parseLocale(store.get(LOCALE_COOKIE)?.value);
    if (stored !== null) {
      return stored;
    }
    const acceptLanguage = (await headers()).get("accept-language");
    return detectLocale(acceptLanguage);
  } catch {
    return DEFAULT_LOCALE;
  }
}
