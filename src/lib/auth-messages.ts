/**
 * Maps a Supabase Auth error to a sentence the user can act on.
 *
 * Deliberately pure and dependency-free so the mapping can be tested without a
 * network. The raw error is never shown to the user: SDK messages are written
 * for developers ("Invalid login credentials"), and an unexpected one can leak
 * implementation detail. Unknown errors fall back to a neutral sentence while
 * the caller keeps the original in the console.
 */
import { t, type Locale } from "@/lib/i18n";

interface AuthErrorLike {
  message?: string;
  code?: string;
  status?: number;
}

export function signInErrorMessage(
  error: AuthErrorLike | null | undefined,
  locale: Locale = "en",
): string {
  if (!error) {
    return t(locale, "auth.error.failed");
  }

  const code = (error.code ?? "").toLowerCase();
  const message = (error.message ?? "").toLowerCase();
  const status = error.status ?? 0;

  if (code === "invalid_credentials" || message.includes("invalid login credentials")) {
    return t(locale, "auth.error.wrongCredentials");
  }

  if (code === "email_not_confirmed" || message.includes("email not confirmed")) {
    return t(locale, "auth.error.emailNotConfirmed");
  }

  if (
    code === "over_request_rate_limit" ||
    code === "too_many_requests" ||
    status === 429 ||
    message.includes("rate limit")
  ) {
    return t(locale, "auth.error.rateLimit");
  }

  if (code === "user_already_exists" || message.includes("already registered")) {
    return t(locale, "auth.error.alreadyExists");
  }

  if (code === "weak_password" || message.includes("password should be")) {
    return t(locale, "auth.error.weakPassword");
  }

  if (message.includes("fetch") || message.includes("network") || message.includes("failed to fetch")) {
    return t(locale, "auth.error.network");
  }

  return t(locale, "auth.error.failed");
}
