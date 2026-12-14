import { describe, expect, it } from "vitest";
import {
  formatRupiah,
  formatSignedRupiah,
  monthSummary,
  totalBalance,
  walletBalance,
} from "@/lib/wallet";
import {
  groupRupiahInput,
  parseRupiahAmount,
  validateTransactionInput,
  validateWalletInput,
} from "@/lib/wallet-input";
import type { Wallet, WalletTransaction } from "@/lib/types";

const WALLET_A = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const WALLET_B = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

function wallet(partial: Partial<Wallet>): Wallet {
  return {
    id: WALLET_A,
    user_id: "user",
    name: "Tunai",
    kind: "cash",
    opening_balance: 0,
    sort_order: 0,
    created_at: "2026-12-14T00:00:00.000Z",
    ...partial,
  };
}

function transaction(
  partial: Partial<WalletTransaction>,
): WalletTransaction {
  return {
    id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
    user_id: "user",
    wallet_id: WALLET_A,
    type: "in",
    amount: 0,
    category: null,
    note: null,
    occurred_on: "2026-12-14",
    created_at: "2026-12-14T00:00:00.000Z",
    ...partial,
  };
}

describe("walletBalance", () => {
  it("is the opening balance plus in minus out, for that wallet only", () => {
    const cash = wallet({ opening_balance: 424_000 });
    const transactions = [
      transaction({ type: "in", amount: 380_000 }),
      transaction({ type: "out", amount: 15_000 }),
      transaction({ wallet_id: WALLET_B, type: "in", amount: 999_000 }),
    ];

    expect(walletBalance(cash, transactions)).toBe(789_000);
  });

  it("can go negative when more went out than was ever recorded in", () => {
    const cash = wallet({ opening_balance: 10_000 });
    expect(
      walletBalance(cash, [transaction({ type: "out", amount: 25_000 })]),
    ).toBe(-15_000);
  });

  it("is just the opening balance with no transactions", () => {
    expect(walletBalance(wallet({ opening_balance: 570 }), [])).toBe(570);
  });
});

describe("totalBalance", () => {
  it("sums every wallet and every movement", () => {
    const wallets = [
      wallet({ id: WALLET_A, opening_balance: 804_000 }),
      wallet({ id: WALLET_B, opening_balance: 1_302_442 }),
    ];
    const transactions = [
      transaction({ wallet_id: WALLET_A, type: "out", amount: 20_000 }),
      transaction({ wallet_id: WALLET_B, type: "in", amount: 50_000 }),
    ];

    expect(totalBalance(wallets, transactions)).toBe(2_136_442);
  });

  it("is zero with no wallets and no transactions", () => {
    expect(totalBalance([], [])).toBe(0);
  });
});

describe("monthSummary", () => {
  it("counts only the named month, in and out separately", () => {
    const transactions = [
      transaction({ type: "in", amount: 380_000, occurred_on: "2026-12-14" }),
      transaction({ type: "out", amount: 15_000, occurred_on: "2026-12-01" }),
      transaction({ type: "out", amount: 20_000, occurred_on: "2026-12-31" }),
      transaction({ type: "in", amount: 999_000, occurred_on: "2026-11-30" }),
      transaction({ type: "out", amount: 888_000, occurred_on: "2027-01-01" }),
    ];

    expect(monthSummary(transactions, "2026-12")).toEqual({
      inTotal: 380_000,
      outTotal: 35_000,
    });
  });

  it("is zeros for a month with no movements", () => {
    expect(monthSummary([], "2026-12")).toEqual({ inTotal: 0, outTotal: 0 });
  });
});

describe("formatRupiah", () => {
  it("groups thousands with dots", () => {
    expect(formatRupiah(2_146_154)).toBe("Rp 2.146.154");
    expect(formatRupiah(380_000)).toBe("Rp 380.000");
    expect(formatRupiah(570)).toBe("Rp 570");
    expect(formatRupiah(0)).toBe("Rp 0");
    expect(formatRupiah(1_000_000_000)).toBe("Rp 1.000.000.000");
  });

  it("puts a real minus sign before the Rp for negatives", () => {
    expect(formatRupiah(-50_000)).toBe("−Rp 50.000");
  });
});

describe("formatSignedRupiah", () => {
  it("signs by direction", () => {
    expect(formatSignedRupiah("in", 380_000)).toBe("+Rp 380.000");
    expect(formatSignedRupiah("out", 15_000)).toBe("−Rp 15.000");
    expect(formatSignedRupiah("out", 0)).toBe("Rp 0");
  });
});

describe("parseRupiahAmount", () => {
  it("accepts the shapes a person writes", () => {
    expect(parseRupiahAmount("380000")).toBe(380_000);
    expect(parseRupiahAmount("380.000")).toBe(380_000);
    expect(parseRupiahAmount("Rp 380.000")).toBe(380_000);
    expect(parseRupiahAmount("rp380.000")).toBe(380_000);
    expect(parseRupiahAmount(" 1.302.442 ")).toBe(1_302_442);
    expect(parseRupiahAmount("570")).toBe(570);
    expect(parseRupiahAmount("0")).toBe(0);
  });

  it("refuses decimals, negatives, commas, and empty input", () => {
    expect(parseRupiahAmount("")).toBeNull();
    expect(parseRupiahAmount("   ")).toBeNull();
    expect(parseRupiahAmount("-5000")).toBeNull();
    expect(parseRupiahAmount("380.5")).toBeNull();
    expect(parseRupiahAmount("380,000")).toBeNull();
    expect(parseRupiahAmount("38.00.000")).toBeNull();
    expect(parseRupiahAmount("abc")).toBeNull();
    expect(parseRupiahAmount("Rp")).toBeNull();
    expect(parseRupiahAmount("1.000.000.000.000")).toBeNull();
  });
});

describe("groupRupiahInput", () => {
  it("groups digits while typing and drops everything else", () => {
    expect(groupRupiahInput("380000")).toBe("380.000");
    expect(groupRupiahInput("Rp 1.302.442")).toBe("1.302.442");
    expect(groupRupiahInput("")).toBe("");
    expect(groupRupiahInput("570")).toBe("570");
  });
});

describe("validateWalletInput", () => {
  it("accepts a named wallet with an empty opening balance as zero", () => {
    expect(
      validateWalletInput({ name: "Tunai", kind: "cash", openingBalance: "" }),
    ).toEqual({});
    expect(
      validateWalletInput({
        name: "Mandiri",
        kind: "bank",
        openingBalance: "1.302.442",
      }),
    ).toEqual({});
  });

  it("refuses a blank or overlong name, an unknown kind, a bad balance", () => {
    const errors = validateWalletInput({
      name: "  ",
      kind: "vault",
      openingBalance: "-5",
    });
    expect(errors.name).toBeDefined();
    expect(errors.kind).toBeDefined();
    expect(errors.openingBalance).toBeDefined();

    expect(
      validateWalletInput({
        name: "x".repeat(41),
        kind: "cash",
        openingBalance: "0",
      }).name,
    ).toBeDefined();
  });

  it("speaks Indonesian when asked", () => {
    const errors = validateWalletInput(
      { name: "", kind: "cash", openingBalance: "" },
      "id",
    );
    expect(errors.name).toBe("Dompet perlu nama.");
  });
});

describe("validateTransactionInput", () => {
  const valid = {
    walletId: WALLET_A,
    type: "in",
    amount: "380.000",
    category: "Manggung",
    note: "",
    occurredOn: "2026-12-14",
  };

  it("accepts a complete movement", () => {
    expect(validateTransactionInput(valid)).toEqual({});
  });

  it("refuses zero and unparsable amounts", () => {
    expect(validateTransactionInput({ ...valid, amount: "0" }).amount).toBeDefined();
    expect(
      validateTransactionInput({ ...valid, amount: "380.5" }).amount,
    ).toBeDefined();
    expect(validateTransactionInput({ ...valid, amount: "" }).amount).toBeDefined();
  });

  it("refuses a non-uuid wallet, an unknown type, and an impossible day", () => {
    const errors = validateTransactionInput({
      ...valid,
      walletId: "not-a-uuid",
      type: "sideways",
      occurredOn: "2026-02-30",
    });
    expect(errors.walletId).toBeDefined();
    expect(errors.type).toBeDefined();
    expect(errors.occurredOn).toBeDefined();
  });

  it("refuses overlong category and note", () => {
    const errors = validateTransactionInput({
      ...valid,
      category: "x".repeat(41),
      note: "x".repeat(201),
    });
    expect(errors.category).toBeDefined();
    expect(errors.note).toBeDefined();
  });
});
