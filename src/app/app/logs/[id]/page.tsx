import Link from "next/link";
import { notFound } from "next/navigation";
import { DeleteLog } from "@/components/delete-log";
import { MasterNote } from "@/components/master-note";
import { requireUser } from "@/lib/auth";
import { getLocale } from "@/lib/get-locale";
import { t } from "@/lib/i18n";
import { getLog, getLogsByDate } from "@/lib/logs";
import { todayIso } from "@/lib/log-input";
import { formatLoggedOn, formatMoment } from "@/lib/format";
import { pillarDotClass } from "@/lib/pillars";

export async function generateMetadata() {
  const locale = await getLocale();
  return { title: t(locale, "logs.detail.title") };
}

export default async function LogPage(props: PageProps<"/app/logs/[id]">) {
  await requireUser();

  const locale = await getLocale();
  const { id } = await props.params;
  // Null here means "not yours or not there". The page cannot tell the
  // difference, so it cannot be used to discover that it exists.
  const log = await getLog(id);

  if (!log) {
    notFound();
  }

  const labels = [
    log.pillar,
    ...log.categories.map((category) => category.name),
  ].filter((label): label is string => Boolean(label));

  // The Master only speaks on today's logs — and a save lands here, so this
  // is the first thing read after writing. Whether this log is the day's
  // first is decided by creation order: getLogsByDate returns oldest first.
  const today = todayIso();
  const isFirstToday =
    log.logged_on === today
      ? (await getLogsByDate(today))[0]?.id === log.id
      : false;

  return (
    <main className="anim-page mx-auto flex w-full max-w-5xl flex-1 flex-col px-6 py-12 sm:px-8">
      <Link
        href="/app"
        className="text-xs uppercase tracking-widest text-zinc-500 underline-offset-4 hover:underline dark:text-zinc-400"
      >
        {t(locale, "logs.detail.back")}
      </Link>

      <article className="pt-10">
        <p className="flex flex-wrap items-center gap-x-2 text-xs uppercase tracking-[0.25em] text-zinc-500 dark:text-zinc-400">
          {log.pillar ? (
            <span
              aria-hidden="true"
              className={`h-2 w-2 rounded-full ${pillarDotClass(log.pillar)}`}
            />
          ) : null}
          <span>
            {[formatLoggedOn(log.logged_on, locale), ...labels].join(" · ")}
          </span>
        </p>

        <h1 className="mt-4 text-4xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
          {log.title ?? formatLoggedOn(log.logged_on, locale)}
        </h1>

        <div className="mt-8">
          <MasterNote forDate={log.logged_on} isFirstToday={isFirstToday} />
        </div>

        <p className="ruled mt-6 whitespace-pre-wrap px-1 text-sm leading-7 text-zinc-700 dark:text-zinc-300">
          {log.body}
        </p>

        <dl className="mt-10 flex flex-col gap-1 border-t border-zinc-200 pt-4 text-xs text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
          <div className="flex gap-2">
            <dt>{t(locale, "logs.detail.written")}</dt>
            <dd className="font-mono">{formatMoment(log.created_at, locale)}</dd>
          </div>
          {log.updated_at !== log.created_at ? (
            <div className="flex gap-2">
              <dt>{t(locale, "logs.detail.changed")}</dt>
              <dd className="font-mono">{formatMoment(log.updated_at, locale)}</dd>
            </div>
          ) : null}
        </dl>

        <div className="mt-8 flex flex-wrap items-center gap-6 border-t border-zinc-200 pt-6 dark:border-zinc-800">
          <Link
            href={`/app/logs/${log.id}/edit`}
            className="text-xs uppercase tracking-widest text-zinc-900 underline underline-offset-4 dark:text-zinc-50"
          >
            {t(locale, "logs.detail.edit")}
          </Link>
          <DeleteLog logId={log.id} />
        </div>
      </article>
    </main>
  );
}
