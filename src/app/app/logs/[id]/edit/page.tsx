import { notFound } from "next/navigation";
import { updateLog } from "@/app/actions/logs";
import { LogForm } from "@/components/log-form";
import { requireUser } from "@/lib/auth";
import { getLocale } from "@/lib/get-locale";
import { t } from "@/lib/i18n";
import { getCategories, getLog, getPillars } from "@/lib/logs";

export async function generateMetadata() {
  const locale = await getLocale();
  return { title: t(locale, "logs.edit.title") };
}

export default async function EditLogPage(props: PageProps<"/app/logs/[id]/edit">) {
  await requireUser();

  const locale = await getLocale();
  const { id } = await props.params;
  const log = await getLog(id);

  if (!log) {
    notFound();
  }

  const [pillars, categories] = await Promise.all([
    getPillars(),
    getCategories(),
  ]);

  return (
    <main className="anim-page mx-auto flex w-full max-w-3xl flex-1 flex-col px-6 py-12 sm:px-8">
      <header className="pb-10">
        <p className="text-xs uppercase tracking-[0.25em] text-zinc-500 dark:text-zinc-400">
          {t(locale, "logs.edit.overline")}
        </p>
        <h1 className="mt-4 text-4xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
          {t(locale, "logs.edit.heading")}
        </h1>
        <p className="mt-3 max-w-md text-sm leading-6 text-zinc-600 dark:text-zinc-400">
          {t(locale, "logs.edit.intro")}
        </p>
      </header>

      <LogForm
        action={updateLog}
        logId={log.id}
        pillars={pillars}
        categories={categories}
        defaults={{
          loggedOn: log.logged_on,
          pillar: log.pillar ?? "",
          categoryIds: log.categories.map((category) => category.id),
          title: log.title ?? "",
          body: log.body,
        }}
        submitLabel={t(locale, "logs.edit.submit")}
        cancelHref={`/app/logs/${log.id}`}
        cancelLabel={t(locale, "logs.edit.cancel")}
      />
    </main>
  );
}
