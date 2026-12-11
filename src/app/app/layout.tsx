import Link from "next/link";
import { signOut } from "@/app/actions/auth";
import { AppNav } from "@/components/app-nav";
import { ExportButton } from "@/components/export-button";
import { LanguageToggle } from "@/components/language-toggle";
import { QuickLog } from "@/components/quick-log";
import { requireUser } from "@/lib/auth";
import { getLocale } from "@/lib/get-locale";
import { t } from "@/lib/i18n";
import { getPillars } from "@/lib/logs";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireUser();
  const locale = await getLocale();
  const pillars = await getPillars();

  return (
    <div className="flex min-h-dvh flex-col">
      {/* One row on a desktop: the app shell is wide enough for the wordmark,
          six sections, the quick log, export and sign-out. The account email
          was the one item this row could not afford, and the sections already
          say who you are; below `sm` the row still wraps rather than squeezing
          the wordmark off the edge. */}
      <header className="relative mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-x-3 gap-y-4 px-6 py-6 sm:gap-x-4 sm:px-8">
        <Link
          href="/"
          className="flex items-center gap-2.5 text-sm font-semibold uppercase tracking-[0.3em] text-zinc-500 transition-colors hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
        >
          <span aria-hidden="true" className="h-2 w-2 rounded-full bg-accent" />
          Again
        </Link>
        <div className="flex w-full items-center justify-between gap-4 sm:w-auto sm:justify-end sm:gap-3">
          <QuickLog pillars={pillars} />
          <AppNav />
          <div className="flex shrink-0 items-center gap-4">
            <ExportButton />
            <LanguageToggle />
            <form action={signOut}>
              <button
                type="submit"
                className="text-xs uppercase tracking-widest text-zinc-500 underline-offset-4 hover:underline dark:text-zinc-400"
              >
                {t(locale, "nav.signOut")}
              </button>
            </form>
          </div>
        </div>
      </header>

      {children}
    </div>
  );
}