import "server-only";

import { cache } from "react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Wallet, WalletTransaction } from "@/lib/types";

/**
 * The only place that reads the money tables.
 *
 * Every query runs as the signed-in user through the anon client, so Row
 * Level Security is what actually decides visibility: there is no user_id
 * filter to forget and no service-role key to fall back on. A row belonging
 * to somebody else is not an error here, it simply does not exist.
 */

const WALLET_COLUMNS =
  "id, user_id, name, kind, opening_balance, sort_order, created_at";
const TRANSACTION_COLUMNS =
  "id, user_id, wallet_id, type, amount, category, note, occurred_on, created_at";

/**
 * The upper bound on a transaction history the Wallet page sums in a single
 * response. Balances are derived from every row, so this read cannot be a
 * page of twenty; the bound keeps it proportional while still covering
 * years of daily movements.
 */
export const WALLET_TRANSACTIONS_LIMIT = 20_000;

/** How many transactions the Wallet page lists under the balances. */
export const RECENT_TRANSACTIONS_LIMIT = 20;

/** The current user's own wallets, in their arranged order. */
export const getWallets = cache(async (): Promise<Wallet[]> => {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("wallets")
    .select(WALLET_COLUMNS)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (error) {
    throw new Error("Your wallets could not be read.");
  }

  return (data ?? []) as Wallet[];
});

/**
 * The current user's own transactions, newest day first. The page derives
 * balances and the month summary from the whole set and lists the first
 * RECENT_TRANSACTIONS_LIMIT of them.
 */
export const getWalletTransactions = cache(
  async (): Promise<WalletTransaction[]> => {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("wallet_transactions")
      .select(TRANSACTION_COLUMNS)
      .order("occurred_on", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(WALLET_TRANSACTIONS_LIMIT);

    if (error) {
      throw new Error("Your transactions could not be read.");
    }

    return (data ?? []) as WalletTransaction[];
  },
);
