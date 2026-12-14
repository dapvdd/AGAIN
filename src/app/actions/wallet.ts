"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getLocale } from "@/lib/get-locale";
import { t } from "@/lib/i18n";
import { isUuid } from "@/lib/log-input";
import {
  isTransactionType,
  isWalletKind,
  parseRupiahAmount,
  validateTransactionInput,
  validateWalletInput,
  type TransactionFormState,
  type TransactionInput,
  type WalletFormState,
  type WalletInput,
} from "@/lib/wallet-input";

/**
 * Every entry point here re-checks the session before touching a row, even
 * though the page that renders the form already did: a Server Action is a
 * public POST endpoint and can be invoked directly, with a forged id, by
 * anyone who knows the URL. Authorization itself is RLS, not this file —
 * the anon client carries the caller's JWT, nothing below ever sends a
 * user_id, and the set_user_id trigger assigns ownership on insert even if
 * one were supplied.
 *
 * Nothing below reports a database message back to the browser: PostgREST
 * errors name the table, the column, and the index, and a form is not the
 * place for a schema detail. Every failure is one of the fixed strings here.
 *
 * Nothing here creates a wallet or a transaction on its own. Money moves
 * only when the user presses save.
 */

export async function createWallet(
  _previous: WalletFormState,
  formData: FormData,
): Promise<WalletFormState> {
  await requireUser();
  const locale = await getLocale();

  const input: WalletInput = {
    name: readString(formData, "name"),
    kind: readString(formData, "kind"),
    openingBalance: readString(formData, "opening_balance"),
  };

  const errors = validateWalletInput(input, locale);
  if (Object.keys(errors).length > 0) {
    return { errors };
  }

  // Validation has already proved these; the narrowing is for the compiler,
  // and the fallbacks are unreachable rather than defaults to rely on.
  const kind = isWalletKind(input.kind) ? input.kind : "other";
  const openingBalance =
    input.openingBalance.trim() === ""
      ? 0
      : (parseRupiahAmount(input.openingBalance) ?? 0);

  const supabase = await createSupabaseServerClient();

  // New wallets go after the ones already arranged. sort_order is only an
  // ordering hint, so reading the current maximum is enough; two wallets
  // created in the same breath may share a value and fall back to
  // created_at order, which is still the order they were added.
  const { data: last } = await supabase
    .from("wallets")
    .select("sort_order")
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();

  const { error } = await supabase.from("wallets").insert({
    name: input.name.trim(),
    kind,
    opening_balance: openingBalance,
    sort_order: (last?.sort_order ?? -1) + 1,
  });

  if (error !== null) {
    return { errors: { form: t(locale, "wallet.error.save") } };
  }

  revalidatePath("/app", "layout");
  redirect("/app/wallet");
}

/**
 * Removing a wallet removes its transactions with it — the foreign key is
 * ON DELETE CASCADE, and the confirm on the page says so before this runs.
 *
 * A plain form action rather than one with state, like deleteCategory: a
 * failed delete leaves the row in the list the action re-renders, which is
 * its own quiet answer.
 */
export async function deleteWallet(formData: FormData): Promise<void> {
  await requireUser();

  const walletId = readString(formData, "wallet_id");
  if (isUuid(walletId)) {
    const supabase = await createSupabaseServerClient();
    await supabase.from("wallets").delete().eq("id", walletId).select("id");
  }

  revalidatePath("/app", "layout");
  redirect("/app/wallet");
}

export async function createTransaction(
  _previous: TransactionFormState,
  formData: FormData,
): Promise<TransactionFormState> {
  await requireUser();
  const locale = await getLocale();

  const input: TransactionInput = {
    walletId: readString(formData, "wallet_id"),
    type: readString(formData, "type"),
    amount: readString(formData, "amount"),
    category: readString(formData, "category"),
    note: readString(formData, "note"),
    occurredOn: readString(formData, "occurred_on"),
  };

  const errors = validateTransactionInput(input, locale);
  if (Object.keys(errors).length > 0) {
    return { errors };
  }

  const supabase = await createSupabaseServerClient();

  // The wallet must be the caller's. RLS already refuses the insert
  // otherwise (the policy checks the wallet's owner too), but reading it
  // back first turns a guessed or foreign id into the same calm
  // "not found" a deleted wallet gets, instead of a generic save failure.
  const { data: wallet } = await supabase
    .from("wallets")
    .select("id")
    .eq("id", input.walletId)
    .maybeSingle();

  if (wallet === null) {
    return { errors: { walletId: t(locale, "wallet.error.walletNotFound") } };
  }

  const type = isTransactionType(input.type) ? input.type : "out";
  const amount = parseRupiahAmount(input.amount) ?? 0;
  const category = input.category.trim();
  const note = input.note.trim();

  const { error } = await supabase.from("wallet_transactions").insert({
    wallet_id: input.walletId,
    type,
    amount,
    category: category === "" ? null : category,
    note: note === "" ? null : note,
    occurred_on: input.occurredOn,
  });

  if (error !== null) {
    return { errors: { form: t(locale, "wallet.error.save") } };
  }

  revalidatePath("/app", "layout");
  redirect("/app/wallet");
}

/** A plain form action, like deleteWallet: the re-rendered list answers. */
export async function deleteTransaction(formData: FormData): Promise<void> {
  await requireUser();

  const transactionId = readString(formData, "transaction_id");
  if (isUuid(transactionId)) {
    const supabase = await createSupabaseServerClient();
    await supabase
      .from("wallet_transactions")
      .delete()
      .eq("id", transactionId)
      .select("id");
  }

  revalidatePath("/app", "layout");
  redirect("/app/wallet");
}

function readString(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}
