"use client";

import { useRef, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { signInErrorMessage } from "@/lib/auth-messages";
import { safeNextPath } from "@/lib/redirect";
import { useLanguage } from "@/components/language-provider";

type Mode = "signin" | "signup";

export function LoginForm() {
  const { t, locale } = useLanguage();
  const searchParams = useSearchParams();
  const [mode, setMode] = useState<Mode>("signin");
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  // A ref, not just the `pending` state: two submit events can fire before a
  // re-render has disabled the button.
  const inFlight = useRef(false);

  const next = searchParams.get("next") ?? "/app";
  const redirectTo = safeNextPath(next);

  /**
   * A full document navigation, not router.replace(). The browser client writes
   * the session cookies synchronously, but the App Router's client navigation
   * can race the cookie write (and the router.refresh() that used to follow it
   * cancelled the replace outright): the proxy then saw no session and bounced
   * back to /login with no message. A real request after the cookies exist has
   * no such race.
   */
  function hardNavigate(to: string) {
    window.location.assign(to);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) {
      return;
    }
    inFlight.current = true;
    setError(null);
    setInfo(null);
    setPending(true);

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");

    try {
      const supabase = getSupabaseBrowserClient();

      if (mode === "signup") {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
        });
        if (signUpError) {
          console.error("Sign-up failed:", signUpError.message);
          setError(signInErrorMessage(signUpError, locale));
          return;
        }
        if (data.session) {
          hardNavigate(redirectTo);
          return;
        }
        setInfo(t("auth.accountCreated"));
        setMode("signin");
        return;
      }

      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (signInError) {
        console.error("Sign-in failed:", signInError.message);
        setError(signInErrorMessage(signInError, locale));
        return;
      }

      hardNavigate(redirectTo);
    } catch (err) {
      console.error("Sign-in request failed:", err);
      setError(signInErrorMessage(err instanceof Error ? err : null, locale));
    } finally {
      inFlight.current = false;
      setPending(false);
    }
  }

  function toggleMode() {
    setMode((current) => (current === "signin" ? "signup" : "signin"));
    setError(null);
    setInfo(null);
  }

  const inputClass =
    "w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none placeholder:text-zinc-400 focus:border-zinc-500 focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50 dark:focus:border-zinc-400 dark:focus-visible:ring-zinc-500 dark:focus-visible:ring-offset-zinc-950";

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="email"
          className="text-xs uppercase tracking-widest text-zinc-500 dark:text-zinc-400"
        >
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          className={inputClass}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="password"
          className="text-xs uppercase tracking-widest text-zinc-500 dark:text-zinc-400"
        >
          {t("auth.password")}
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete={mode === "signin" ? "current-password" : "new-password"}
          minLength={8}
          required
          className={inputClass}
        />
      </div>

      <div aria-live="assertive">
        {error && (
          <p role="alert" className="text-sm text-red-600 dark:text-red-400">
            {error}
          </p>
        )}
        {info && (
          <p className="text-sm text-zinc-600 dark:text-zinc-400">{info}</p>
        )}
      </div>

      <button
        type="submit"
        disabled={pending}
        aria-busy={pending}
        className="btn-lift mt-2 rounded-md bg-zinc-900 px-4 py-2.5 text-sm font-medium text-zinc-50 transition-colors hover:bg-zinc-800 disabled:opacity-60 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
      >
        {pending
          ? t("auth.working")
          : mode === "signin"
            ? t("auth.signIn")
            : t("auth.createAccount")}
      </button>

      <button
        type="button"
        onClick={toggleMode}
        className="text-xs tracking-wide text-zinc-500 underline-offset-4 hover:underline dark:text-zinc-400"
      >
        {mode === "signin" ? t("auth.noAccount") : t("auth.haveAccount")}
      </button>
    </form>
  );
}
