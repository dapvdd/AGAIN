export interface Profile {
  id: string;
  email: string | null;
  created_at: string;
  updated_at: string;
}

/**
 * The fixed compass. Not user-owned: the seven rows are seeded by the
 * migration and are only readable, never writable, from the client.
 */
export interface Pillar {
  key: string;
  label: string;
  sort_order: number;
}

/** A user-owned label for organising logs. */
export interface Category {
  id: string;
  user_id: string;
  name: string;
  created_at: string;
  updated_at: string;
}

/**
 * A category as the management page shows it: the row, plus how many of the
 * user's logs carry it. The count is derived, not stored, and is the only
 * thing that makes the consequence of a delete sayable out loud.
 */
export interface CategorySummary {
  id: string;
  name: string;
  logCount: number;
}

/** One dated entry in a user's archive. */
export interface Log {
  id: string;
  user_id: string;
  logged_on: string;
  pillar: string | null;
  title: string | null;
  body: string;
  created_at: string;
  updated_at: string;
}

/** A log with its categories resolved. */
export interface LogWithCategories extends Log {
  categories: Category[];
}

/** What kind of place a wallet is. Labels are localized; keys are not. */
export type WalletKind = "cash" | "bank" | "ewallet" | "other";

/**
 * One place money sits. `opening_balance` is whole rupiah — what was in the
 * wallet when it was added; the current balance is derived from it plus the
 * wallet's transactions, never stored.
 */
export interface Wallet {
  id: string;
  user_id: string;
  name: string;
  kind: WalletKind;
  opening_balance: number;
  sort_order: number;
  created_at: string;
}

/** Direction of a movement. `amount` is always positive; this carries sign. */
export type TransactionType = "in" | "out";

/** One movement of money into or out of one wallet, on one calendar day. */
export interface WalletTransaction {
  id: string;
  user_id: string;
  wallet_id: string;
  type: TransactionType;
  /** Whole rupiah, always > 0. */
  amount: number;
  category: string | null;
  note: string | null;
  occurred_on: string;
  created_at: string;
}
