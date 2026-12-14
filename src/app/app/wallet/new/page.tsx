import Link from "next/link";
import { TransactionForm } from "@/components/transaction-form";
import { requireUser } from "@/lib/auth";
import { getLocale } from "@/lib/get-locale";
import { t } from "@/lib/i18n";
import { todayIso } from "@/lib/log-input";
import { getWallets } from "@/lib/wallets";

export async function generateMetadata() {
  const locale = await getLocale();
  return { title: t(locale, "wallet.new.title") };
}

/**
 * Record one movement of money. The day defaults to the user's own today
 * (WIB), computed on the server so the form opens on the right calendar
 * day even when the browser is somewhere else.
 */
export default async function NewTransactionPage() {
  await requireUser();
  const locale = await getLocale();
  const wallets = await getWallets();

  return (
    <main className="anim-page mx-auto flex w-full max-w-3xl flex-1 flex-col px-6 py-12 sm:px-8">
      <header className="pb-10">
        <p className="text-xs uppercase tracking-[0.25em] text-zinc-500 dark:text-zinc-400">
          {t(locale, "wallet.new.overline")}
        </p>
        <h1 className="mt-4 text-4xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
          {t(locale, "wallet.new.heading")}
        </h1>
        <p className="mt-3 max-w-md text-sm leading-6 text-zinc-600 dark:text-zinc-400">
          {t(locale, "wallet.new.intro")}
        </p>
      </header>

      {wallets.length === 0 ? (
        <section className="rounded-xl border border-dashed border-zinc-300 bg-white/70 px-6 py-10 sm:px-10 dark:border-zinc-700 dark:bg-zinc-950/60">
          <h2 className="text-lg font-medium text-zinc-900 dark:text-zinc-50">
            {t(locale, "wallet.empty")}
          </h2>
          <p className="mt-2 max-w-md text-sm leading-6 text-zinc-600 dark:text-zinc-400">
            {t(locale, "wallet.new.noWallets")}
          </p>
          <Link
            href="/app/wallet/wallets/new"
            className="btn-lift mt-6 inline-block rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-zinc-50 transition-colors hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            {t(locale, "wallet.emptyCta")}
          </Link>
        </section>
      ) : (
        <TransactionForm wallets={wallets} today={todayIso()} />
      )}
    </main>
  );
}
