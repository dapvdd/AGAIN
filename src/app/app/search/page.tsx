import type { CSSProperties } from "react";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getLocale } from "@/lib/get-locale";
import { t } from "@/lib/i18n";
import { searchLogs } from "@/lib/logs";
import { firstLine, formatLoggedOn } from "@/lib/format";
import { pillarDotClass } from "@/lib/pillars";
import {
  SEARCH_QUERY_MAX_LENGTH,
  normalizeSearchQuery,
} from "@/lib/search";

/**
 * The archive by words rather than by day.
 *
 * Like History, the whole view is server-rendered and driven by one query
 * parameter — ?q= — rather than by client state, so a search can be shared,
 * bookmarked, and reached with the back button, and the page needs no
 * JavaScript to work. The box is a plain GET form: submitting it is a
 * navigation, not a request, which keeps the query in the URL where the rest
 * of the app already keeps its state.
 */
export async function generateMetadata() {
  const locale = await getLocale();
  return { title: t(locale, "search.title") };
}

export default async function SearchPage(props: PageProps<"/app/search">) {
  await requireUser();

  const locale = await getLocale();
  const params = await props.searchParams;
  const query = normalizeSearchQuery(
    typeof params.q === "string" ? params.q : undefined,
  );

  const results = query === null ? null : await searchLogs(query);

  return (
    <main className="anim-page mx-auto flex w-full max-w-5xl flex-1 flex-col px-6 py-12 sm:px-8">
      <header className="pb-8">
        <p className="text-xs uppercase tracking-[0.25em] text-zinc-500 dark:text-zinc-400">
          {t(locale, "search.overline")}
        </p>
        <h1 className="mt-4 text-4xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
          {t(locale, "search.heading")}
        </h1>
        <p className="mt-3 max-w-md text-sm leading-6 text-zinc-600 dark:text-zinc-400">
          {t(locale, "search.intro")}
        </p>
      </header>

      <form
        action="/app/search"
        method="get"
        role="search"
        className="flex flex-col gap-3 sm:flex-row sm:items-center"
      >
        <label htmlFor="q" className="sr-only">
          {t(locale, "search.label")}
        </label>
        <input
          id="q"
          key={query ?? "empty"}
          name="q"
          type="search"
          defaultValue={query ?? ""}
          maxLength={SEARCH_QUERY_MAX_LENGTH}
          placeholder={t(locale, "search.placeholder")}
          className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none placeholder:text-zinc-400 focus:border-zinc-500 focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50 dark:focus:border-zinc-400 dark:focus-visible:ring-zinc-500 dark:focus-visible:ring-offset-zinc-950"
        />
        <button
          type="submit"
          className="btn-lift shrink-0 rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-zinc-50 transition-colors hover:bg-zinc-800 focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200 dark:focus-visible:ring-zinc-500 dark:focus-visible:ring-offset-zinc-950"
        >
          {t(locale, "search.button")}
        </button>
      </form>

      <section className="mt-10 border-t border-zinc-200 pt-8 dark:border-zinc-800">
        {results === null ? (
          <div className="rounded-xl border border-dashed border-zinc-300 bg-white/70 px-6 py-8 dark:border-zinc-700 dark:bg-zinc-950/60">
            <p className="text-sm leading-7 text-zinc-500 dark:text-zinc-400">
              {t(locale, "search.empty")}
              <br />
              {t(locale, "search.emptyBody")}
            </p>
          </div>
        ) : results.logs.length === 0 ? (
          <div className="rounded-xl border border-dashed border-zinc-300 bg-white/70 px-6 py-8 dark:border-zinc-700 dark:bg-zinc-950/60">
            <p className="text-sm leading-7 text-zinc-500 dark:text-zinc-400">
              {t(locale, "search.noResults", { query: query ?? "" })}
              <br />
              {t(locale, "search.tryFewer")}
            </p>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-baseline justify-between gap-4">
              <h2 className="text-xs uppercase tracking-[0.25em] text-zinc-500 dark:text-zinc-400">
                {t(locale, results.logs.length === 1 ? "search.matches" : "search.matchesPlural", { count: results.logs.length })}
              </h2>
              {results.truncated ? (
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {t(locale, "search.truncated", { count: results.logs.length })}
                </p>
              ) : null}
            </div>

            <ul className="mt-4 flex flex-col">
              {results.logs.map((log, index) => {
                const labels = [
                  log.pillar,
                  ...log.categories.map((category) => category.name),
                ].filter((label): label is string => Boolean(label));

                return (
                  <li
                    key={log.id}
                    className="anim-row border-b border-zinc-200 last:border-b-0 dark:border-zinc-800"
                    style={{ "--i": index } as CSSProperties}
                  >
                    <Link
                      href={`/app/logs/${log.id}`}
                      className="group flex flex-col gap-2 py-6 sm:flex-row sm:gap-6"
                    >
                      <p className="font-mono text-xs uppercase tracking-widest text-zinc-500 sm:w-40 sm:shrink-0 dark:text-zinc-400">
                        {formatLoggedOn(log.logged_on, locale)}
                      </p>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-zinc-900 group-hover:underline dark:text-zinc-50">
                          {log.title ?? firstLine(log.body)}
                        </p>
                        {log.title ? (
                          <p className="mt-1 line-clamp-2 text-sm leading-6 text-zinc-600 dark:text-zinc-400">
                            {log.body}
                          </p>
                        ) : null}
                        {labels.length > 0 ? (
                          <p className="mt-2 flex flex-wrap items-center gap-x-2 text-xs uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
                            {log.pillar ? (
                              <span className="flex items-center gap-1.5">
                                <span
                                  aria-hidden="true"
                                  className={`h-1.5 w-1.5 rounded-full ${pillarDotClass(log.pillar)}`}
                                />
                                {log.pillar}
                              </span>
                            ) : null}
                            {log.categories.length > 0 ? (
                              <span>
                                {log.pillar ? "· " : ""}
                                {log.categories
                                  .map((category) => category.name)
                                  .join(" · ")}
                              </span>
                            ) : null}
                          </p>
                        ) : null}
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </section>
    </main>
  );
}
