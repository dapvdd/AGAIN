import Link from "next/link";
import { getLocale } from "@/lib/get-locale";
import { t } from "@/lib/i18n";

/**
 * App-scoped 404.
 * Rendered inside the authenticated /app layout so navigation, visual language,
 * and user context are preserved.
 */
export default async function NotFound() {
  const locale = await getLocale();

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-6 py-12 sm:px-8">
      <header className="pb-8">
        <p className="text-xs uppercase tracking-[0.25em] text-zinc-500 dark:text-zinc-400">
          {t(locale, "notfound.overline")}
        </p>
        <h1 className="mt-4 text-2xl font-medium tracking-tight text-zinc-900 dark:text-zinc-50">
          {t(locale, "notfound.heading")}
        </h1>
      </header>

      <section className="border-t border-zinc-200 pt-8 dark:border-zinc-800">
        <p className="text-sm leading-7 text-zinc-500 dark:text-zinc-400">
          {t(locale, "notfound.body")}
          <br />
          {t(locale, "notfound.bodySecond")}
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-6">
          <Link
            href="/app"
            className="text-xs uppercase tracking-widest text-zinc-900 underline underline-offset-4 dark:text-zinc-50"
          >
            {t(locale, "notfound.back")}
          </Link>
          <Link
            href="/app/search"
            className="text-xs uppercase tracking-widest text-zinc-500 underline-offset-4 hover:underline dark:text-zinc-400"
          >
            {t(locale, "notfound.search")}
          </Link>
        </div>
      </section>
    </main>
  );
}
