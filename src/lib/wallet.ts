import type { TransactionType, Wallet, WalletTransaction } from "@/lib/types";

/**
 * The money arithmetic, pure and framework-free.
 *
 * A balance is never stored: it is the wallet's opening balance plus every
 * 'in' minus every 'out', derived from the same rows the page lists. The
 * number on screen can therefore always be explained by the entries beneath
 * it — the same honesty rule the insights page counts by.
 *
 * Amounts are whole rupiah. Formatting is the same in both UI languages:
 * "Rp" and dot thousand separators, the way the amounts are written where
 * the money actually is.
 */

/** The signed contribution of one transaction to its wallet's balance. */
export function signedAmount(
  transaction: Pick<WalletTransaction, "type" | "amount">,
): number {
  return transaction.type === "in" ? transaction.amount : -transaction.amount;
}

/** One wallet's current balance: opening, plus in, minus out. */
export function walletBalance(
  wallet: Pick<Wallet, "id" | "opening_balance">,
  transactions: readonly WalletTransaction[],
): number {
  let balance = wallet.opening_balance;
  for (const transaction of transactions) {
    if (transaction.wallet_id === wallet.id) {
      balance += signedAmount(transaction);
    }
  }
  return balance;
}

/** Every wallet together: the number the Wallet page leads with. */
export function totalBalance(
  wallets: readonly Wallet[],
  transactions: readonly WalletTransaction[],
): number {
  let total = 0;
  for (const wallet of wallets) {
    total += wallet.opening_balance;
  }
  for (const transaction of transactions) {
    total += signedAmount(transaction);
  }
  return total;
}

export interface MonthSummary {
  /** Total that came in during the month, whole rupiah, >= 0. */
  inTotal: number;
  /** Total that went out during the month, whole rupiah, >= 0. */
  outTotal: number;
}

/**
 * What moved in one calendar month (`yearMonth` is `YYYY-MM`, matched
 * against `occurred_on`'s own prefix — a calendar day belongs to its month
 * in every time zone, so no zone conversion is involved).
 */
export function monthSummary(
  transactions: readonly WalletTransaction[],
  yearMonth: string,
): MonthSummary {
  let inTotal = 0;
  let outTotal = 0;
  for (const transaction of transactions) {
    if (!transaction.occurred_on.startsWith(yearMonth)) {
      continue;
    }
    if (transaction.type === "in") {
      inTotal += transaction.amount;
    } else {
      outTotal += transaction.amount;
    }
  }
  return { inTotal, outTotal };
}

/**
 * Whole rupiah with dot thousand separators: 2146154 -> "Rp 2.146.154",
 * 0 -> "Rp 0", -50000 -> "−Rp 50.000" (a real minus sign, U+2212, so it
 * sits at the same height as the digits it negates).
 */
export function formatRupiah(amount: number): string {
  const sign = amount < 0 ? "−" : "";
  const digits = String(Math.abs(Math.trunc(amount)));
  const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${sign}Rp ${grouped}`;
}

/**
 * A transaction's amount with its direction: "+Rp 380.000" for money in,
 * "−Rp 15.000" for money out. The sign is part of the reading, not a
 * colour the reader has to decode.
 */
export function formatSignedRupiah(
  type: TransactionType,
  amount: number,
): string {
  return type === "in" ? `+${formatRupiah(amount)}` : formatRupiah(-amount);
}
