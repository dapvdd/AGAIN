/**
 * Maps a Supabase Auth error to a sentence the user can act on.
 *
 * Deliberately pure and dependency-free so the mapping can be tested without a
 * network. The raw error is never shown to the user: SDK messages are written
 * for developers ("Invalid login credentials"), and an unexpected one can leak
 * implementation detail. Unknown errors fall back to a neutral sentence while
 * the caller keeps the original in the console.
 */

interface AuthErrorLike {
  message?: string;
  code?: string;
  status?: number;
}

export function signInErrorMessage(error: AuthErrorLike | null | undefined): string {
  if (!error) {
    return "Sign-in failed. Try again.";
  }

  const code = (error.code ?? "").toLowerCase();
  const message = (error.message ?? "").toLowerCase();
  const status = error.status ?? 0;

  if (code === "invalid_credentials" || message.includes("invalid login credentials")) {
    return "Wrong email or password.";
  }

  if (code === "email_not_confirmed" || message.includes("email not confirmed")) {
    return "Confirm your email address first. Check your inbox for the link.";
  }

  if (
    code === "over_request_rate_limit" ||
    code === "too_many_requests" ||
    status === 429 ||
    message.includes("rate limit")
  ) {
    return "Too many attempts. Wait a minute and try again.";
  }

  if (code === "user_already_exists" || message.includes("already registered")) {
    return "That email already has an account. Sign in instead.";
  }

  if (code === "weak_password" || message.includes("password should be")) {
    return "That password is too weak. Use at least 8 characters.";
  }

  if (message.includes("fetch") || message.includes("network") || message.includes("failed to fetch")) {
    return "Could not reach the server. Check your connection and try again.";
  }

  return "Sign-in failed. Try again.";
}
