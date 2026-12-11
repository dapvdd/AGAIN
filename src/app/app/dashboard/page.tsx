import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { MasterNote } from "@/components/master-note";
import { requireUser } from "@/lib/auth";
import { getLocale } from "@/lib/get-locale";
import { t, type Locale } from "@/lib/i18n";
import { getLogDatesBetween } from "@/lib/logs";
import { todayIso } from "@/lib/log-input";
import {
  monthAbbreviations,
  monthOfDate,
  weekdayLabels,
} from "@/lib/calendar";
import {
  CONSISTENCY_WEEKS,
  buildConsistency,
  consistencyWindow,
  type ConsistencyDay,
  type ConsistencyWeek,
} from "@/lib/consistency";
import { formatLoggedOn } from "@/lib/format";

/**
 * The archive measured, rather than read.
 *
 * The only page here with no query parameters: there is nothing to choose,
 * so there is nothing to put in a URL. It is server-rendered like every other
 * page in the app and needs no JavaScript — the whole grid is plain elements,
 * and the numbers beside it are the same numbers a screen reader reads.
 *
 * The tone is deliberately quiet. A day with nothing on it is an empty square,
 * not a red mark: a missed day is not a failure, and a page that treated it
 * like one would be measuring guilt rather than consistency.
 */
export async function generateMetadata() {
  const locale = await getLocale();
  return { title: t(locale, "consistency.title") };
}

export default async function DashboardPage() {
  await requireUser();

  const locale = await getLocale();
  const today = todayIso();
  const window = consistencyWindow(today);
  const dates =
    window === null ? [] : await getLogDatesBetween(window.start, window.endExclusive);

  const counts = new Map<string, number>();
  for (const date of dates) {
    counts.set(date, (counts.get(date) ?? 0) + 1);
  }

  const consistency = buildConsistency(counts, today);

  return (
    <main className="anim-page mx-auto flex w-full max-w-5xl flex-1 flex-col px-6 py-12 sm:px-8">
      <header className="flex flex-wrap items-end justify-between gap-4 pb-8">
        <div>
          <p className="text-xs uppercase tracking-[0.25em] text-zinc-500 dark:text-zinc-400">
            {t(locale, "consistency.overline")}
          </p>
          <h1 className="mt-4 text-4xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
            {t(locale, "consistency.heading")}
          </h1>
          <p className="mt-3 max-w-md text-sm leading-6 text-zinc-600 dark:text-zinc-400">
            {t(locale, "consistency.intro")}
          </p>
        </div>

        <div className="flex items-end gap-4">
          <Link
            href={`/app/logs/new?date=${today}`}
            className="btn-lift shrink-0 rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-zinc-50 transition-colors hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            {t(locale, "consistency.logToday")}
          </Link>
          {/* The ridgeline: one small ink landscape, top-right beside the
              title. It is a quiet picture for a quiet page — it sits next to
              the heading and goes no further. */}
          <Image
            src="/images/consistency-ridge.jpg"
            alt=""
            width={1920}
            height={1280}
            className="hidden w-44 rounded-[2px] border border-zinc-200 object-cover sm:block lg:w-56 dark:border-zinc-800"
          />
        </div>
      </header>

      <MasterNote />

      {/* Totals beside the grid on a desktop: the two belong together, and
          a full-width row of four identical boxes was the flattest thing on
          this page. */}
      <div className="grid gap-12 lg:grid-cols-5 lg:gap-10">
        <section aria-label={t(locale, "consistency.totals")} className="lg:col-span-2">
          <h2 className="text-xs uppercase tracking-[0.25em] text-zinc-500 dark:text-zinc-400">
            {t(locale, "consistency.totals")}
          </h2>
          <div className="mt-4 grid grid-cols-2 gap-px border border-zinc-200 bg-zinc-200 dark:border-zinc-800 dark:bg-zinc-800">
            <Stat label={t(locale, "consistency.currentStreak")} value={consistency.currentStreak} unit={t(locale, "consistency.unitDays")} />
            <Stat
              label={t(locale, "consistency.longestRun")}
              value={consistency.longestStreak}
              unit={t(locale, "consistency.unitDays")}
            />
            <Stat
              label={t(locale, "consistency.daysLogged")}
              value={consistency.daysLogged}
              unit={t(locale, "consistency.unitOf", { total: consistency.windowDays })}
            />
            <Stat
              label={t(locale, "consistency.thisMonth")}
              value={consistency.thisMonth}
              unit={
                consistency.lastMonth === 0
                  ? t(locale, "consistency.unitEntries")
                  : t(locale, "consistency.unitEntriesLastMonth", { count: consistency.lastMonth })
              }
            />
          </div>
        </section>

        <section className="border-t border-zinc-200 pt-8 lg:col-span-3 lg:border-t-0 lg:pt-0 dark:border-zinc-800">
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <h2 className="text-xs uppercase tracking-[0.25em] text-zinc-500 dark:text-zinc-400">
              {t(locale, "consistency.lastWeeks", { count: CONSISTENCY_WEEKS })}
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {t(locale, consistency.entriesLogged === 1 ? "consistency.entriesWritten" : "consistency.entriesWrittenPlural", { count: consistency.entriesLogged })}
            </p>
          </div>

          {consistency.weeks.length === 0 ? (
            <p className="mt-6 text-sm leading-7 text-zinc-500 dark:text-zinc-400">
              {t(locale, "consistency.nothingToMeasure")}
            </p>
          ) : (
            <div className="mt-6 flex gap-2">
              <WeekdayGutter locale={locale} />

              <div className="min-w-0 flex-1 overflow-x-auto pb-1">
                <div
                  role="img"
                  aria-label={summary(consistency.daysLogged, consistency.entriesLogged, consistency.windowDays, locale)}
                >
                  <div className="flex min-w-max gap-1 pb-1">
                    {consistency.weeks.map((week, index) => (
                      <span
                        key={week.start}
                        className="w-3 shrink-0 text-[10px] uppercase tracking-widest text-zinc-400 dark:text-zinc-600"
                      >
                        {monthTick(week, consistency.weeks[index - 1], locale)}
                      </span>
                    ))}
                  </div>

                  <div className="flex min-w-max gap-1">
                    {consistency.weeks.map((week, weekIndex) => (
                      <div
                        key={week.start}
                        className="anim-cell flex w-3 shrink-0 flex-col gap-1"
                        style={{ "--i": weekIndex } as CSSProperties}
                      >
                        {week.days.map((day) => (
                          <span
                            key={day.date}
                            title={cellTitle(day, locale)}
                            className={`h-3 w-3 rounded-[2px] ${tone(day)}`}
                          />
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          <Legend locale={locale} />
        </section>
      </div>
    </main>
  );
}

function Stat({
  label,
  value,
  unit,
}: {
  label: string;
  value: number;
  unit: string;
}) {
  return (
    <div className="bg-white px-4 py-5 dark:bg-zinc-950">
      <p className="text-[10px] uppercase tracking-[0.2em] text-zinc-500 dark:text-zinc-400">
        {label}
      </p>
      <p className="mt-3 font-mono text-3xl font-medium tracking-tight tabular-nums text-zinc-900 dark:text-zinc-50">
        {value}
      </p>
      <p className="mt-1 text-[10px] uppercase tracking-widest text-zinc-400 dark:text-zinc-500">
        {unit}
      </p>
    </div>
  );
}

/**
 * Monday, Wednesday, Friday: enough orientation to read the columns without
 * repeating the same word seven times.
 */
function WeekdayGutter({ locale }: { locale: Locale }) {
  const labels = weekdayLabels(locale);
  return (
    <div
      aria-hidden="true"
      className="grid shrink-0 grid-rows-7 gap-1 pt-5 text-[10px] uppercase leading-3 text-zinc-400 dark:text-zinc-600"
    >
      {[labels[0], "", labels[2], "", labels[4], "", ""].map((label, index) => (
        <span key={index}>{label}</span>
      ))}
    </div>
  );
}

function Legend({ locale }: { locale: Locale }) {
  return (
    <div className="mt-6 flex items-center gap-2 text-[10px] uppercase tracking-widest text-zinc-400 dark:text-zinc-500">
      <span>{t(locale, "consistency.fewer")}</span>
      {["bg-zinc-200 dark:bg-zinc-800", "bg-heat-1", "bg-heat-2", "bg-heat-3", "bg-heat-4"].map(
        (tone) => (
          <span key={tone} className={`h-3 w-3 rounded-[2px] ${tone}`} />
        ),
      )}
      <span>{t(locale, "consistency.more")}</span>
    </div>
  );
}

/**
 * The step of green a square gets. Four is the ceiling: past that the archive
 * is not more consistent, just more talkative, and the darkest tone is
 * already the strongest thing on the page. Zero stays grey — an empty day is
 * not a failure, so it does not get the accent.
 */
function tone(day: ConsistencyDay): string {
  if (day.future) {
    // A day that has not happened is not an empty day: leave the cell blank
    // rather than drawing a square that looks like a missed one.
    return "bg-transparent";
  }
  if (day.isToday) {
    return "ring-1 ring-inset ring-accent " + fill(day.count);
  }
  return fill(day.count);
}

function fill(count: number): string {
  switch (count) {
    case 0:
      return "bg-zinc-200 dark:bg-zinc-800";
    case 1:
      return "bg-heat-1";
    case 2:
      return "bg-heat-2";
    case 3:
      return "bg-heat-3";
    default:
      return "bg-heat-4";
  }
}

function cellTitle(day: ConsistencyDay, locale: Locale): string {
  if (day.future) {
    return `${formatLoggedOn(day.date, locale)} — ${t(locale, "consistency.notYet")}`;
  }
  return `${formatLoggedOn(day.date, locale)} — ${t(locale, day.count === 1 ? "consistency.cellLogs" : "consistency.cellLogsPlural", { count: day.count })}`;
}

/** The month a column belongs to, labelled once where the month turns over. */
function monthTick(week: ConsistencyWeek, previous: ConsistencyWeek | undefined, locale: Locale): string {
  const month = monthOfDate(week.start);
  if (month === null) {
    return "";
  }
  if (previous !== undefined) {
    const before = monthOfDate(previous.start);
    if (before !== null && before.month === month.month) {
      return "";
    }
  }
  return monthAbbreviations(locale)[month.month - 1];
}

function summary(daysLogged: number, entriesLogged: number, windowDays: number, locale: Locale): string {
  return t(locale, "consistency.summary", { days: windowDays, logged: daysLogged, entries: entriesLogged });
}
