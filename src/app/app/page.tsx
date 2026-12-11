import type { CSSProperties } from "react";
import Link from "next/link";
import { MasterNote } from "@/components/master-note";
import { requireUser } from "@/lib/auth";
import { getLocale } from "@/lib/get-locale";
import { t } from "@/lib/i18n";
import { getPillars, getRecentLogs, RECENT_LOGS_LIMIT } from "@/lib/logs";
import { firstLine, formatLoggedOn, singleParam } from "@/lib/format";
import { pillarDotClass } from "@/lib/pillars";

export async function generateMetadata() {
  const locale = await getLocale();
  return { title: t(locale, "logs.title") };
}

export default async function AppPage(props: PageProps<"/app">) {
  await requireUser();

  const locale = await getLocale();
  const params = await props.searchParams;
  const pillarParam = singleParam(params.pillar);

  // The two reads do not depend on each other unless a filter has to be
  // checked. Validating ?pillar needs the compass, but nothing else does, and
  // an absent filter is already valid — so the plain /app request, which is
  // what every visit starts with, reads the compass and the archive at the
  // same time instead of one after the other. A filtered request keeps waiting
  // for the keys, because there the order is the answer: an unknown pillar has
  // to fall back to the whole archive rather than query for nothing.
  const compass = getPillars();
  const archive =
    pillarParam === undefined
      ? getRecentLogs(RECENT_LOGS_LIMIT)
      : compass.then((keys) =>
          getRecentLogs(
            RECENT_LOGS_LIMIT,
            keys.some((pillar) => pillar.key === pillarParam)
              ? pillarParam
              : undefined,
          ),
        );

  const [pillars, logs] = await Promise.all([compass, archive]);

  const pillarFilter =
    pillarParam && pillars.some((p) => p.key === pillarParam)
      ? pillarParam
      : null;

  const activePillar = pillarFilter
    ? pillars.find((p) => p.key === pillarFilter)
    : null;

  return (
    <main className="anim-page mx-auto flex w-full max-w-5xl flex-1 flex-col px-6 py-12 sm:px-8">
      <header className="flex flex-wrap items-center justify-between gap-4 pb-8">
        <div>
          <h1 className="text-4xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
            {t(locale, "logs.title")}
          </h1>
          <p className="mt-3 max-w-md text-sm leading-6 text-zinc-600 dark:text-zinc-400">
            {t(locale, "logs.intro")}
          </p>
        </div>
        <Link
          href="/app/logs/new"
          className="btn-lift rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-zinc-50 transition-colors hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          {t(locale, "logs.addLog")}
        </Link>
      </header>

      <MasterNote />

      <nav
        aria-label={t(locale, "logs.filterByPillar")}
        className="flex flex-wrap gap-2 pb-6"
      >
        <Link
          href="/app"
          className={pillClass(!pillarFilter)}
          aria-current={!pillarFilter ? "page" : undefined}
        >
          {t(locale, "logs.all")}
        </Link>
        {pillars.map((pillar) => (
          <Link
            key={pillar.key}
            href={`/app?pillar=${pillar.key}`}
            className={pillClass(pillarFilter === pillar.key)}
            aria-current={pillarFilter === pillar.key ? "page" : undefined}
          >
            <span
              aria-hidden="true"
              className={`h-1.5 w-1.5 rounded-full ${pillarDotClass(pillar.key)}`}
            />
            {pillar.label}
          </Link>
        ))}
      </nav>

      {logs.length === 0 ? (
        <section className="rounded-xl border border-dashed border-zinc-300 bg-white/70 px-6 py-10 sm:px-10 dark:border-zinc-700 dark:bg-zinc-950/60">
          <h2 className="text-lg font-medium text-zinc-900 dark:text-zinc-50">
            {activePillar
              ? t(locale, "logs.emptyPillar", {
                  // English lowercases the pillar ("No gym logs yet.");
                  // Indonesian keeps the pillar name as it stands.
                  pillar:
                    locale === "id"
                      ? activePillar.label
                      : activePillar.label.toLowerCase(),
                })
              : t(locale, "logs.empty")}
          </h2>
          <p className="mt-2 max-w-md text-sm leading-6 text-zinc-600 dark:text-zinc-400">
            {t(locale, "logs.emptyBody")}
          </p>
          <Link
            href="/app/logs/new"
            className="btn-lift mt-6 inline-block rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-zinc-50 transition-colors hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            {t(locale, "logs.writeFirst")}
          </Link>
        </section>
      ) : (
        <ul className="flex flex-col border-t border-zinc-200 dark:border-zinc-800">
          {logs.map((log, index) => {
            const labels = [
              log.pillar,
              ...log.categories.map((category) => category.name),
            ].filter((label): label is string => Boolean(label));

            return (
              <li
                key={log.id}
                className="anim-row border-b border-zinc-200 dark:border-zinc-800"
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
      )}
    </main>
  );
}

function pillClass(isActive: boolean): string {
  const base =
    "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs uppercase tracking-widest transition-all duration-150 ease-out";
  const active =
    "border-zinc-900 bg-zinc-900 text-zinc-50 dark:border-zinc-50 dark:bg-zinc-50 dark:text-zinc-900";
  const inactive =
    "border-zinc-300 text-zinc-500 hover:border-zinc-400 hover:text-zinc-900 dark:border-zinc-700 dark:text-zinc-400 dark:hover:border-zinc-500 dark:hover:text-zinc-100";
  return `${base} ${isActive ? active : inactive}`;
}
