import Image from "next/image";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getLocale } from "@/lib/get-locale";
import { t, type Locale } from "@/lib/i18n";
import { getArchiveForInsights, getCategories, getPillars } from "@/lib/logs";
import { todayIso } from "@/lib/log-input";
import {
  MIN_INSIGHT_DAYS,
  buildInsights,
  hasEnoughInsightData,
  weekdaySummary,
} from "@/lib/insights";import type {
  InsightLog,
  MonthSummary,
  PillarInsight,
  WeekdayInsight,
} from "@/lib/insights";
import { formatLoggedOn, formatMoment } from "@/lib/format";
import { pillarDotClass } from "@/lib/pillars";

export async function generateMetadata() {
  const locale = await getLocale();
  return { title: t(locale, "insights.title") };
}

const INSIGHT_WEEKS = 12;

/**
 * The archive measured for meaning — personal, explainable insights from the
 * user's own data. No psychologising, no guilt, every number traceable to a
 * record. Server-rendered, no query parameters, no client JavaScript beyond
 * what Next.js already ships.
 */
export default async function InsightsPage() {
  await requireUser();

  const [pillars, categories, logs] = await Promise.all([
    getPillars(),
    getCategories(),
    getArchiveForInsights(),
  ]);

  // Adapt the DAL rows to the pure module's minimal shape.
  const insightLogs: InsightLog[] = logs.map((log) => ({
    id: log.id,
    logged_on: log.logged_on,
    pillar: log.pillar,
    title: log.title,
    body: log.body,
    created_at: log.created_at,
    categoryIds: log.categories.map((category) => category.id),
  }));

  const today = todayIso();
  const locale = await getLocale();
  const report = buildInsights(insightLogs, today, pillars, categories, INSIGHT_WEEKS, locale);

  if (report === null) {
    return (
      <main className="anim-page mx-auto flex w-full max-w-5xl flex-1 flex-col px-6 py-12 sm:px-8">
        <header className="flex items-start justify-between gap-6 pb-8">
          <div>
            <p className="text-xs uppercase tracking-[0.25em] text-zinc-500 dark:text-zinc-400">
              {t(locale, "insights.overline")}
            </p>
            <h1 className="mt-4 text-4xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
              {t(locale, "insights.heading")}
            </h1>
            <p className="mt-3 text-sm leading-6 text-zinc-600 dark:text-zinc-400">
              {t(locale, "insights.introEmpty")}
            </p>
          </div>
          <Image
            src="/images/insights-figure.jpg"
            alt=""
            width={1600}
            height={1600}
            className="hidden w-28 shrink-0 rounded-[2px] border border-zinc-200 object-cover sm:block lg:w-32 dark:border-zinc-800"
          />
        </header>
        <section className="mt-10 rounded-xl border border-dashed border-zinc-300 bg-white/70 px-6 py-8 sm:px-8 dark:border-zinc-700 dark:bg-zinc-950/60">
          <p className="max-w-md text-sm leading-6 text-zinc-600 dark:text-zinc-400">
            {t(locale, "insights.emptyBody")}
          </p>
          <Link
            href="/app/logs/new"
            className="btn-lift mt-6 inline-block rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-zinc-50 transition-colors hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            {t(locale, "insights.writeFirst")}
          </Link>
        </section>
      </main>
    );
  }

  const { totals, pillars: pillarData, categories: categoryData, weekdays, milestones, months } = report;

  // A conclusion needs enough days behind it. Seven distinct written days is
  // the bar: below it, "you log most on Wednesday" describes one Wednesday,
  // not a rhythm. Totals and month counts stay visible because they are
  // records, not inferences.
  const enoughToConclude = hasEnoughInsightData(totals);
  const daysMissing = MIN_INSIGHT_DAYS - totals.daysLogged;

  return (
    <main className="anim-page mx-auto flex w-full max-w-5xl flex-1 flex-col px-6 py-12 sm:px-8">
      <header className="flex items-start justify-between gap-6 pb-8">
        <div>
          <p className="text-xs uppercase tracking-[0.25em] text-zinc-500 dark:text-zinc-400">
            {t(locale, "insights.overline")}
          </p>
          <h1 className="mt-4 text-4xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
            {t(locale, "insights.heading")}
          </h1>
          <p className="mt-3 text-sm leading-6 text-zinc-600 dark:text-zinc-400">
            {t(locale, "insights.intro")}
          </p>
        </div>
        {/* The figure under the stars: one small square, top-right beside the
            intro. The same restraint as History and Consistency — a picture
            that stays in its corner. */}
        <Image
          src="/images/insights-figure.jpg"
          alt=""
          width={1600}
          height={1600}
          className="hidden w-28 shrink-0 rounded-[2px] border border-zinc-200 object-cover sm:block lg:w-32 dark:border-zinc-800"
        />
      </header>

      {/* Totals */}
      <TotalsBlock totals={totals} locale={locale} />

      {!enoughToConclude ? (
        <section
          aria-label={t(locale, "insights.notEnough")}
          className="mt-12 rounded-xl bg-accent-soft px-6 py-6"
        >
          <h2 className="text-xs uppercase tracking-[0.25em] text-zinc-500 dark:text-zinc-400">
            {t(locale, "insights.notEnough")}
          </h2>
          <p className="mt-3 max-w-xl text-sm leading-6 text-zinc-600 dark:text-zinc-400">
            {t(locale, "insights.notEnoughBody", {
              logged: totals.daysLogged,
              needed: MIN_INSIGHT_DAYS,
              missing: daysMissing,
              dayWord: t(locale, daysMissing === 1 ? "insights.dayWord" : "insights.dayWordPlural"),
            })}
          </p>
        </section>
      ) : null}

      {enoughToConclude ? (
        <>
          {/* Pillars and weekdays sit side by side on a desktop: two short
              patterns, not two full-width rows of the same grey. */}
          <div className="mt-12 grid gap-12 lg:grid-cols-2 lg:gap-x-12">
            {/* Pillars */}
            <section className="border-t border-zinc-200 pt-8 dark:border-zinc-800" aria-label={t(locale, "insights.pillarsAria")}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-xs uppercase tracking-[0.25em] text-zinc-500 dark:text-zinc-400">
                  {t(locale, "insights.pillarsHeading", { weeks: INSIGHT_WEEKS })}
                </h2>
                <WindowLabel start={totals.window.start} end={totals.window.end} locale={locale} />
              </div>
              <PillarGrid pillars={pillarData} locale={locale} />
            </section>

            {/* Weekdays */}
            <section className="border-t border-zinc-200 pt-8 dark:border-zinc-800" aria-label={t(locale, "insights.weekdaysAria")}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-xs uppercase tracking-[0.25em] text-zinc-500 dark:text-zinc-400">
                  {t(locale, "insights.weekdaysHeading")}
                </h2>
                <WindowLabel start={totals.window.start} end={totals.window.end} locale={locale} />
              </div>
              <WeekdayInsight row={weekdays} locale={locale} />
            </section>
          </div>

          {/* Categories */}
          <section className="mt-12 border-t border-zinc-200 pt-8 dark:border-zinc-800" aria-label={t(locale, "nav.categories")}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-xs uppercase tracking-[0.25em] text-zinc-500 dark:text-zinc-400">
                {t(locale, "insights.categoriesHeading")}
              </h2>
              <WindowLabel start={totals.window.start} end={totals.window.end} locale={locale} />
            </div>
            {categoryData.length === 0 ? (
              <p className="mt-4 text-sm text-zinc-500 dark:text-zinc-400">
                {t(locale, "insights.noCategories")}
              </p>
            ) : (
              <CategoryBars categories={categoryData} />
            )}
          </section>
        </>
      ) : null}

      {/* Monthly view */}
      <section className="mt-12 border-t border-zinc-200 pt-8 dark:border-zinc-800" aria-label={t(locale, "insights.monthsAria")}>
        <h2 className="text-xs uppercase tracking-[0.25em] text-zinc-500 dark:text-zinc-400">
          {t(locale, "insights.monthsHeading")}
        </h2>
        <MonthList months={months} locale={locale} />
      </section>

      {/* Milestones */}
      <section className="mt-12 border-t border-zinc-200 pt-8 dark:border-zinc-800" aria-label={t(locale, "insights.milestonesAria")}>
        <h2 className="text-xs uppercase tracking-[0.25em] text-zinc-500 dark:text-zinc-400">
          {t(locale, "insights.milestonesHeading")}
        </h2>
        <p className="mt-2 text-sm leading-6 text-zinc-600 dark:text-zinc-400">
          {t(locale, "insights.milestonesIntro")}
        </p>
        <MilestoneList milestones={milestones} locale={locale} />
      </section>
    </main>
  );
}

// ----------------------------------------------------------------------------
// Small presentational pieces. Everything lives here or in pure lib modules;
// the page holds no query, no state, no client interaction.
// ----------------------------------------------------------------------------

function WindowLabel({ start, end, locale }: { start: string; end: string; locale: Locale }) {
  return (
    <p className="text-[10px] uppercase tracking-widest text-zinc-400 dark:text-zinc-500">
      {formatLoggedOn(start, locale)} — {formatLoggedOn(end, locale)}
    </p>
  );
}

function Stat({ label, value, unit }: { label: string; value: string | number; unit?: string }) {
  return (
    <div className="bg-white px-4 py-5 dark:bg-zinc-950">
      <p className="text-[10px] uppercase tracking-[0.2em] text-zinc-500 dark:text-zinc-400">
        {label}
      </p>
      <p className="mt-3 font-mono text-3xl font-medium tracking-tight tabular-nums text-zinc-900 dark:text-zinc-50">
        {value}
      </p>
      {unit ? (
        <p className="mt-1 text-[10px] uppercase tracking-widest text-zinc-400 dark:text-zinc-500">
          {unit}
        </p>
      ) : null}
    </div>
  );
}

function TotalsBlock({ totals, locale }: { totals: { daysLogged: number; entries: number; entriesPerDay: number; spanDays: number }; locale: Locale }) {
  return (
    <section
      aria-label={t(locale, "insights.overallAria")}
      className="grid grid-cols-2 gap-px border border-zinc-200 bg-zinc-200 sm:grid-cols-4 dark:border-zinc-800 dark:bg-zinc-800"
    >
      <Stat label={t(locale, "insights.daysLogged")} value={totals.daysLogged} unit={t(locale, "insights.inWindow")} />
      <Stat label={t(locale, "insights.entries")} value={totals.entries} unit={t(locale, "insights.inWindow")} />
      <Stat label={t(locale, "insights.entriesPerDay")} value={totals.entriesPerDay} unit={t(locale, "insights.whenYouWrite")} />
      <Stat label={t(locale, "insights.archiveSpan")} value={totals.spanDays} unit={t(locale, "insights.unitDays")} />
    </section>
  );
}

function PillarGrid({ pillars, locale }: { pillars: PillarInsight[]; locale: Locale }) {
  return (
    <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
      {pillars.map((pillar) => {
        const empty = pillar.entries === 0;
        return (
          <li
            key={pillar.key}
            className="rounded-md border border-zinc-200 p-3 dark:border-zinc-800"
          >
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium uppercase tracking-widest text-zinc-900 dark:text-zinc-50">
                {pillar.label}
              </p>
              <span className="text-[10px] uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
                {empty ? "—" : `${pillar.daysLogged}${t(locale, "insights.daysSuffix")}`}
              </span>
            </div>
            {empty ? (
              <p className="mt-3 text-[10px] text-zinc-500 dark:text-zinc-400">
                {t(locale, "insights.notLoggedYet")}
              </p>
            ) : (
              <>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
                  <div
                    className={`h-full rounded-full ${pillarDotClass(pillar.key)}`}
                    style={{ width: `${Math.round(pillar.consistency * 100)}%` }}
                  />
                </div>
                <p className="mt-2 text-[10px] tabular-nums text-zinc-500 dark:text-zinc-400">
                  {pillar.entries}{" "}
                  {t(locale, pillar.entries === 1 ? "insights.entry" : "insights.entriesWord")}
                </p>
              </>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function WeekdayInsight({ row, locale }: { row: WeekdayInsight[]; locale: Locale }) {
  return (
    <ul className="mt-4 flex flex-col gap-1.5">
      {row.map((day) => (
        <li key={day.label} className="flex items-center gap-3">
          <span className="w-8 text-[10px] uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
            {day.label}
          </span>
          <div className="flex h-4 flex-1 overflow-hidden rounded bg-zinc-100 dark:bg-zinc-900">
            {Array.from({ length: Math.min(day.entries, 10) }).map((_, i) => (
              <span
                key={i}
                className="w-1 shrink-0 bg-accent"
              />
            ))}
          </div>
          <span className="w-24 text-right text-[10px] tabular-nums text-zinc-500 dark:text-zinc-400">
            {weekdaySummary(day, locale)}
          </span>
        </li>
      ))}
    </ul>
  );
}

function CategoryBars({ categories }: { categories: { id: string; name: string; entries: number }[] }) {
  const max = Math.max(1, ...categories.map((c) => c.entries));
  return (
    <ul className="mt-4 flex flex-col gap-2">
      {categories.slice(0, 12).map((category) => (
        <li key={category.id} className="flex items-center gap-3">
          <span className="w-32 truncate text-xs text-zinc-900 dark:text-zinc-50">
            {category.name}
          </span>
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
            <div
              className="h-full rounded-full bg-accent"
              style={{ width: `${(category.entries / max) * 100}%` }}
            />
          </div>
          <span className="w-12 text-right text-[10px] tabular-nums text-zinc-500 dark:text-zinc-400">
            {category.entries}
          </span>
        </li>
      ))}
    </ul>
  );
}

function MonthList({ months, locale }: { months: MonthSummary[]; locale: Locale }) {
  if (months.length === 0) {
    return <p className="mt-4 text-sm text-zinc-500 dark:text-zinc-400">{t(locale, "insights.noMonths")}</p>;
  }
  return (
    <ul className="mt-4 flex flex-col">
      {months.slice(-12).reverse().map((month) => (
        <li
          key={month.key}
          className="flex items-center justify-between gap-4 border-b border-zinc-200 py-2.5 last:border-b-0 dark:border-zinc-800"
        >
          <Link
            href={`/app/history?month=${month.key}`}
            className="text-xs uppercase tracking-widest text-zinc-700 underline-offset-4 hover:underline dark:text-zinc-300"
          >
            {month.label}
          </Link>
          <p className="text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
            {t(locale, "insights.monthEntries", { count: month.entries })} · {month.daysLogged}{t(locale, "insights.daysSuffix")}
            {month.deltaEntries !== 0 ? (
              <span className="ml-2 text-zinc-400 dark:text-zinc-500">
                {month.deltaEntries > 0 ? "+" : ""}
                {month.deltaEntries}
              </span>
            ) : null}
          </p>
        </li>
      ))}
    </ul>
  );
}

function MilestoneList({ milestones, locale }: { milestones: { kind: string; label: string; log: InsightLog; message: string }[]; locale: Locale }) {
  if (milestones.length === 0) {
    return <p className="mt-4 text-sm text-zinc-500 dark:text-zinc-400">{t(locale, "insights.noneYet")}</p>;
  }
  return (
    <ul className="mt-4 flex flex-col">
      {milestones.reverse().map((milestone) => (
        <li
          key={`${milestone.kind}-${milestone.log.id}`}
          className="flex items-center justify-between gap-4 border-b border-zinc-200 py-3 last:border-b-0 dark:border-zinc-800"
        >
          <div className="min-w-0">
            <p className="text-sm font-medium text-zinc-900 dark:text-zinc-50">
              {milestone.label}
            </p>
            <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">
              {milestone.message}
            </p>
          </div>
          <Link
            href={`/app/logs/${milestone.log.id}`}
            className="shrink-0 text-xs uppercase tracking-widest text-zinc-500 underline-offset-4 hover:underline dark:text-zinc-400"
          >
            {formatMoment(milestone.log.created_at, locale)}
          </Link>
        </li>
      ))}
    </ul>
  );
}
