import { getLocale } from "@/lib/get-locale";
import { t } from "@/lib/i18n";

/**
 * Loading state for the Wallet page (/app/wallet).
 *
 * Matches the layout of WalletPage:
 * - Overline, title, and intro
 * - Total balance hero placeholder
 * - Wallet row placeholders
 */
export default async function WalletLoading() {
  const locale = await getLocale();

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-6 py-12 sm:px-8">
      <header className="pb-8">
        <p className="text-xs uppercase tracking-[0.25em] text-zinc-500 dark:text-zinc-400">
          {t(locale, "wallet.overline")}
        </p>
        <h1 className="mt-4 text-4xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
          {t(locale, "wallet.heading")}
        </h1>
        <p className="mt-3 max-w-md text-sm leading-6 text-zinc-600 dark:text-zinc-400">
          {t(locale, "wallet.intro")}
        </p>
      </header>

      <div
        role="status"
        aria-label={t(locale, "loading.wallet")}
        className="flex flex-col animate-pulse"
      >
        <div className="pb-10">
          <div className="h-3 w-24 rounded bg-zinc-200/80 dark:bg-zinc-800/80" />
          <div className="mt-3 h-10 w-56 rounded bg-zinc-200/80 dark:bg-zinc-800/80" />
          <div className="mt-4 h-3 w-72 rounded bg-zinc-100 dark:bg-zinc-900" />
        </div>

        <ul className="flex flex-col border-t border-zinc-200 dark:border-zinc-800">
          {[1, 2, 3].map((i) => (
            <li
              key={i}
              className="flex items-center justify-between border-b border-zinc-200 py-5 dark:border-zinc-800"
            >
              <div className="flex flex-col gap-1.5">
                <div className="h-4 w-28 rounded bg-zinc-200/80 dark:bg-zinc-800/80" />
                <div className="h-3 w-16 rounded bg-zinc-100 dark:bg-zinc-900" />
              </div>
              <div className="h-4 w-24 rounded bg-zinc-100 dark:bg-zinc-900" />
            </li>
          ))}
        </ul>
        <span className="sr-only">{t(locale, "loading.wallet")}</span>
      </div>
    </main>
  );
}
