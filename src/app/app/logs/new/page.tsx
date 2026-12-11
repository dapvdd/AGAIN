import { createLog } from "@/app/actions/logs";
import { LogForm } from "@/components/log-form";
import { requireUser } from "@/lib/auth";
import { getLocale } from "@/lib/get-locale";
import { t } from "@/lib/i18n";
import { isDateOnly } from "@/lib/log-input";
import { getCategories, getPillars } from "@/lib/logs";

export async function generateMetadata() {
  const locale = await getLocale();
  return { title: t(locale, "logs.new.title") };
}

/**
 * ?date=YYYY-MM-DD lets the calendar offer a day directly. The value is
 * checked with the same calendar rule the form and the actions use, so a
 * hand-edited URL cannot prefill an impossible day; without it the form
 * falls back to the user's own today.
 */
export default async function NewLogPage(props: PageProps<"/app/logs/new">) {
  await requireUser();

  const params = await props.searchParams;
  const requested =
    typeof params.date === "string" ? params.date : undefined;
  const presetDate = requested !== undefined && isDateOnly(requested)
    ? requested
    : null;

  const [pillars, categories] = await Promise.all([
    getPillars(),
    getCategories(),
  ]);

  const locale = await getLocale();

  return (
    <main className="anim-page mx-auto flex w-full max-w-3xl flex-1 flex-col px-6 py-12 sm:px-8">
      <header className="pb-10">
        <p className="text-xs uppercase tracking-[0.25em] text-zinc-500 dark:text-zinc-400">
          {t(locale, "logs.new.overline")}
        </p>
        <h1 className="mt-4 text-4xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
          {t(locale, "logs.new.heading")}
        </h1>
        <p className="mt-3 max-w-md text-sm leading-6 text-zinc-600 dark:text-zinc-400">
          {t(locale, "logs.new.intro")}
        </p>
      </header>

      <LogForm
        action={createLog}
        pillars={pillars}
        categories={categories}
        copilotEnabled
        defaults={
          presetDate
            ? {
                loggedOn: presetDate,
                pillar: "",
                categoryIds: [],
                title: "",
                body: "",
              }
            : undefined
        }
        submitLabel={t(locale, "logs.new.submit")}
        cancelHref="/app"
        cancelLabel={t(locale, "logs.new.cancel")}
      />
    </main>
  );
}
