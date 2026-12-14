/**
 * Input rules for the Wallet surface. Deliberately dependency-free and
 * framework-free, like log-input.ts and category-input.ts, so the component
 * that draws the form and the Server Actions that persist it cannot disagree
 * about what a usable amount is. The database constraints in
 * 20261214000100_wallets.sql remain the backstop; this module exists so the
 * user is told what is wrong instead of being refused by a check violation.
 *
 * Nothing here reads a session or a user id. Ownership is decided by the
 * authenticated session and by RLS, never by a value that arrives in a form.
 */
import { t, type Locale } from "@/lib/i18n";
import { isDateOnly, isUuid } from "@/lib/log-input";
import type { TransactionType, WalletKind } from "@/lib/types";

export const WALLET_NAME_MAX_LENGTH = 40;
export const TRANSACTION_CATEGORY_MAX_LENGTH = 40;
export const TRANSACTION_NOTE_MAX_LENGTH = 200;

/**
 * The largest amount the UI accepts, whole rupiah. Far above any honest
 * personal balance, far below where a JavaScript number stops being exact —
 * the column is bigint, but the arithmetic happens here.
 */
export const AMOUNT_MAX = 999_999_999_999;

export const WALLET_KINDS: readonly WalletKind[] = [
  "cash",
  "bank",
  "ewallet",
  "other",
] as const;

export function isWalletKind(value: string): value is WalletKind {
  return (WALLET_KINDS as readonly string[]).includes(value);
}

export function isTransactionType(value: string): value is TransactionType {
  return value === "in" || value === "out";
}

/**
 * A rupiah amount as typed, or null when it is not one.
 *
 * Accepts the shapes a person actually writes: "380000", "380.000",
 * "Rp 380.000", "rp380.000". Dots are thousand separators and must group by
 * three, so "380.5" and "38.00.000" are refused rather than guessed at —
 * a decimal point in a no-decimals currency is a mistake to surface, not a
 * value to invent. Negatives, commas, and empty input are refused; zero
 * parses (an opening balance may be zero) and the validators below decide
 * where zero is allowed.
 */
export function parseRupiahAmount(raw: string): number | null {
  const cleaned = raw.trim().replace(/^rp\s*/i, "").replace(/\s+/g, "");
  if (cleaned === "") {
    return null;
  }
  if (!/^\d+$/.test(cleaned) && !/^\d{1,3}(\.\d{3})+$/.test(cleaned)) {
    return null;
  }
  const value = Number(cleaned.replaceAll(".", ""));
  if (!Number.isSafeInteger(value) || value > AMOUNT_MAX) {
    return null;
  }
  return value;
}

/**
 * Group typed digits with dot separators for display while typing:
 * "380000" -> "380.000". Non-digits are dropped, so the field can never
 * hold a shape parseRupiahAmount would refuse.
 */
export function groupRupiahInput(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 12);
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

export interface WalletInput {
  name: string;
  kind: string;
  /** As typed; parsed by the validator. */
  openingBalance: string;
}

export type WalletFormField = "name" | "kind" | "openingBalance" | "form";
export type WalletFormErrors = Partial<Record<WalletFormField, string>>;

export interface WalletFormState {
  errors: WalletFormErrors;
}

export const EMPTY_WALLET_FORM_STATE: WalletFormState = { errors: {} };

export function validateWalletInput(
  input: WalletInput,
  locale: Locale = "en",
): WalletFormErrors {
  const errors: WalletFormErrors = {};

  const name = input.name.trim();
  if (name === "") {
    errors.name = t(locale, "wallet.error.nameNeeded");
  } else if (name.length > WALLET_NAME_MAX_LENGTH) {
    errors.name = t(locale, "wallet.error.nameLong", {
      max: WALLET_NAME_MAX_LENGTH,
    });
  }

  if (!isWalletKind(input.kind)) {
    errors.kind = t(locale, "wallet.error.kind");
  }

  // An empty opening balance is zero, not an error: a wallet added before
  // anything is in it is a normal thing to do.
  if (input.openingBalance.trim() !== "") {
    const opening = parseRupiahAmount(input.openingBalance);
    if (opening === null) {
      errors.openingBalance = t(locale, "wallet.error.openingBalance");
    }
  }

  return errors;
}

export interface TransactionInput {
  walletId: string;
  type: string;
  /** As typed; parsed by the validator. */
  amount: string;
  category: string;
  note: string;
  occurredOn: string;
}

export type TransactionFormField =
  | "walletId"
  | "type"
  | "amount"
  | "category"
  | "note"
  | "occurredOn"
  | "form";
export type TransactionFormErrors = Partial<
  Record<TransactionFormField, string>
>;

export interface TransactionFormState {
  errors: TransactionFormErrors;
}

export const EMPTY_TRANSACTION_FORM_STATE: TransactionFormState = {
  errors: {},
};

export function validateTransactionInput(
  input: TransactionInput,
  locale: Locale = "en",
): TransactionFormErrors {
  const errors: TransactionFormErrors = {};

  if (!isUuid(input.walletId)) {
    errors.walletId = t(locale, "wallet.error.walletPick");
  }

  if (!isTransactionType(input.type)) {
    errors.type = t(locale, "wallet.error.type");
  }

  const amount = parseRupiahAmount(input.amount);
  if (amount === null || amount <= 0) {
    errors.amount = t(locale, "wallet.error.amount");
  }

  if (input.category.trim().length > TRANSACTION_CATEGORY_MAX_LENGTH) {
    errors.category = t(locale, "wallet.error.categoryLong", {
      max: TRANSACTION_CATEGORY_MAX_LENGTH,
    });
  }

  if (input.note.trim().length > TRANSACTION_NOTE_MAX_LENGTH) {
    errors.note = t(locale, "wallet.error.noteLong", {
      max: TRANSACTION_NOTE_MAX_LENGTH,
    });
  }

  if (!isDateOnly(input.occurredOn)) {
    errors.occurredOn = t(locale, "form.error.day");
  }

  return errors;
}
