import type { CSSProperties } from "react";
import Link from "next/link";
import { DeleteTransaction, DeleteWallet } from "@/components/wallet-delete";
import { requireUser } from "@/lib/auth";
import { formatLoggedOn } from "@/lib/format";
import { getLocale } from "@/lib/get-locale";
import { t, type DictKey } from "@/lib/i18n";
import { todayIso } from "@/lib/log-input";
import {
  formatRupiah,
  formatSignedRupiah,
  monthSummary,
  totalBalance,
  walletBalance,
} from "@/lib/wallet";
import {
  RECENT_TRANSACTIONS_LIMIT,
  getWalletTransactions,
  getWallets,
} from "@/lib/wallets";

export async function generateMetadata() {
  const locale = await getLocale();
  return { title: t(locale, "wallet.title") };
}

const KIND_LABEL_KEYS: Record<string, DictKey> = {
  cash: "wallet.kind.cash",
  bank: "wallet.kind.bank",
  ewallet: "wallet.kind.ewallet",
  other: "wallet.kind.other",
};

const primaryButtonClass =
  "btn-lift rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-zinc-50 transition-colors hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200";

const quietButtonClass =
  "btn-lift rounded-md border border-zinc-300 bg-white px-4 py-2 text-sm text-zinc-700 transition-colors hover:border-zinc-400 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-zinc-600";

/**
 * Where the money sits, and how it moves.
 *
 * Balances are derived here from the opening balance plus every movement —
 * never stored, never rounded — so the total at the top is always explained
 * by the wallets and the lines beneath it. Amounts stay "Rp" with dot
 * separators in both languages; wallet names, categories, and notes are the
 * user's own words and are never translated.
 */
export default async function WalletPage() {
  await requireUser();
  const locale = await getLocale();
  const [wallets, transactions] = await Promise.all([
    getWallets(),
    getWalletTransactions(),
  ]);

  const total = totalBalance(wallets, transactions);
  const month = monthSummary(transactions, todayIso().slice(0, 7));
  const recent = transactions.slice(0, RECENT_TRANSACTIONS_LIMIT);
  const walletNames = new Map(wallets.map((wallet) => [wallet.id, wallet.name]));

  return (
    <main className="anim-page mx-auto flex w-full max-w-5xl flex-1 flex-col px-6 py-12 sm:px-8">
      <header className="flex flex-wrap items-end justify-between gap-4 pb-8">
        <div>
          <p className="text-xs uppercase tracking-[0.25em] text-zinc-500 dark:text-zinc-400">
            {t(locale, "wallet.overline")}
          </p>
          <h1 className="mt-4 text-4xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
            {t(locale, "wallet.heading")}
          </h1>
          <p className="mt-3 max-w-md text-sm leading-6 text-zinc-600 dark:text-zinc-400">
            {t(locale, "wallet.intro")}
          </p>
        </div>
        {wallets.length > 0 ? (
          <div className="flex flex-wrap items-center gap-3">
            <Link href="/app/wallet/new" className={primaryButtonClass}>
              {t(locale, "wallet.addTransaction")}
            </Link>
            <Link href="/app/wallet/wallets/new" className={quietButtonClass}>
              {t(locale, "wallet.addWallet")}
            </Link>
          </div>
        ) : null}
      </header>

      {wallets.length === 0 ? (
        <section className="rounded-xl border border-dashed border-zinc-300 bg-white/70 px-6 py-10 sm:px-10 dark:border-zinc-700 dark:bg-zinc-950/60">
          <h2 className="text-lg font-medium text-zinc-900 dark:text-zinc-50">
            {t(locale, "wallet.empty")}
          </h2>
          <p className="mt-2 max-w-md text-sm leading-6 text-zinc-600 dark:text-zinc-400">
            {t(locale, "wallet.emptyBody")}
          </p>
          <Link
            href="/app/wallet/wallets/new"
            className={`${primaryButtonClass} mt-6 inline-block`}
          >
            {t(locale, "wallet.emptyCta")}
          </Link>
        </section>
      ) : (
        <>
          <section aria-label={t(locale, "wallet.totalBalance")} className="pb-10">
            <p className="text-xs uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
              {t(locale, "wallet.totalBalance")}
            </p>
            <p className="mt-2 font-mono text-4xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
              {formatRupiah(total)}
            </p>
            <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-400">
              <span className="text-xs uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
                {t(locale, "wallet.thisMonth")}
              </span>{" "}
              <span className="font-mono">
                {t(locale, "wallet.monthSummary", {
                  inAmount: formatSignedRupiah("in", month.inTotal),
                  outAmount: formatSignedRupiah("out", month.outTotal),
                })}
              </span>
            </p>
          </section>

          <section aria-label={t(locale, "wallet.walletsHeading")} className="pb-12">
            <h2 className="pb-4 text-xs uppercase tracking-[0.25em] text-zinc-500 dark:text-zinc-400">
              {t(locale, "wallet.walletsHeading")}
            </h2>
            <ul className="flex flex-col border-t border-zinc-200 dark:border-zinc-800">
              {wallets.map((wallet, index) => (
                <li
                  key={wallet.id}
                  className="anim-row border-b border-zinc-200 dark:border-zinc-800"
                  style={{ "--i": index } as CSSProperties}
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 py-5">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-zinc-900 dark:text-zinc-50">
                        {wallet.name}
                      </p>
                      <p className="mt-1 text-xs uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
                        {t(locale, KIND_LABEL_KEYS[wallet.kind])}
                      </p>
                    </div>
                    <div className="flex items-baseline gap-6">
                      <p
                        aria-label={t(locale, "wallet.balanceOf", {
                          name: wallet.name,
                        })}
                        className="font-mono text-base text-zinc-900 dark:text-zinc-50"
                      >
                        {formatRupiah(walletBalance(wallet, transactions))}
                      </p>
                      <DeleteWallet walletId={wallet.id} />
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section aria-label={t(locale, "wallet.recentHeading")}>
            <h2 className="pb-4 text-xs uppercase tracking-[0.25em] text-zinc-500 dark:text-zinc-400">
              {t(locale, "wallet.recentHeading")}
            </h2>
            {recent.length === 0 ? (
              <div className="rounded-xl border border-dashed border-zinc-300 bg-white/70 px-6 py-10 sm:px-10 dark:border-zinc-700 dark:bg-zinc-950/60">
                <p className="text-lg font-medium text-zinc-900 dark:text-zinc-50">
                  {t(locale, "wallet.noTransactions")}
                </p>
                <p className="mt-2 max-w-md text-sm leading-6 text-zinc-600 dark:text-zinc-400">
                  {t(locale, "wallet.noTransactionsBody")}
                </p>
              </div>
            ) : (
              <ul className="flex flex-col border-t border-zinc-200 dark:border-zinc-800">
                {recent.map((transaction, index) => {
                  const detail = [transaction.category, transaction.note]
                    .filter((part): part is string => Boolean(part))
                    .join(" · ");
                  return (
                    <li
                      key={transaction.id}
                      className="anim-row border-b border-zinc-200 dark:border-zinc-800"
                      style={{ "--i": index } as CSSProperties}
                    >
                      <div className="flex flex-wrap items-baseline gap-x-6 gap-y-2 py-5">
                        <p className="font-mono text-xs uppercase tracking-widest text-zinc-500 sm:w-40 sm:shrink-0 dark:text-zinc-400">
                          {formatLoggedOn(transaction.occurred_on, locale)}
                        </p>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-zinc-900 dark:text-zinc-50">
                            {walletNames.get(transaction.wallet_id) ?? ""}
                          </p>
                          {detail ? (
                            <p className="mt-1 text-sm leading-6 text-zinc-600 dark:text-zinc-400">
                              {detail}
                            </p>
                          ) : null}
                        </div>
                        <div className="flex items-baseline gap-6">
                          <p
                            className={
                              transaction.type === "in"
                                ? "font-mono text-base text-accent"
                                : "font-mono text-base text-zinc-900 dark:text-zinc-50"
                            }
                          >
                            {formatSignedRupiah(
                              transaction.type,
                              transaction.amount,
                            )}
                          </p>
                          <DeleteTransaction transactionId={transaction.id} />
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </>
      )}
    </main>
  );
}
