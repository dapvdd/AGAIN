import Link from "next/link";
import { PillarList } from "@/components/pillar-list";
import { LanguageToggle } from "@/components/language-toggle";
import { getCurrentUser } from "@/lib/auth";
import { getLocale } from "@/lib/get-locale";
import { t } from "@/lib/i18n";

export default async function Home() {
  const user = await getCurrentUser();
  const locale = await getLocale();

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-between px-6 py-16 sm:px-8 sm:py-24">
      <header className="flex items-center justify-between">
        <p className="flex items-center gap-2.5 text-sm font-semibold uppercase tracking-[0.3em] text-zinc-500 dark:text-zinc-400">
          <span aria-hidden="true" className="h-2 w-2 rounded-full bg-accent" />
          Again
        </p>
        <div className="flex items-center gap-4">
          <LanguageToggle />
          <Link
            href={user ? "/app" : "/login"}
            className="text-xs uppercase tracking-widest text-zinc-500 underline-offset-4 hover:underline dark:text-zinc-400"
          >
            {user ? t(locale, "home.enter") : t(locale, "home.signIn")}
          </Link>
        </div>
      </header>

      <section className="py-16 sm:py-24">
        <h1 className="max-w-2xl text-4xl font-semibold leading-tight tracking-tight text-zinc-900 sm:text-[56px] sm:leading-[60px] dark:text-zinc-50">
          If today fails, start <span className="text-accent">AGAIN.</span>
        </h1>
        <p className="mt-6 max-w-xl text-base leading-7 text-zinc-600 dark:text-zinc-400">
          {t(locale, "home.tagline")}
        </p>
      </section>

      <section>
        <h2 className="text-xs uppercase tracking-[0.25em] text-zinc-500 dark:text-zinc-400">
          {t(locale, "home.corePillars")}
        </h2>
        <div className="mt-5 border-t border-zinc-200 pt-5 dark:border-zinc-800">
          <PillarList />
        </div>
      </section>

      <footer className="mt-16 border-t border-zinc-200 pt-6 dark:border-zinc-800">
        <p className="text-xs uppercase tracking-[0.25em] text-zinc-500 dark:text-zinc-400">
          {t(locale, "home.motto")}
        </p>
      </footer>
    </main>
  );
}
