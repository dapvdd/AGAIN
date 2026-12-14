"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { createTransaction } from "@/app/actions/wallet";
import { useLanguage } from "@/components/language-provider";
import { formatHumanDay } from "@/lib/format";
import type { DictKey } from "@/lib/i18n";
import {
  EMPTY_TRANSACTION_FORM_STATE,
  TRANSACTION_CATEGORY_MAX_LENGTH,
  TRANSACTION_NOTE_MAX_LENGTH,
  groupRupiahInput,
} from "@/lib/wallet-input";
import type { TransactionType, Wallet } from "@/lib/types";

/**
 * One movement of money, recorded by hand. Nothing here is automatic: the
 * type, the amount, and the wallet are the user's choices, and the row is
 * written only when they press save. The server re-validates everything
 * with the same rules (wallet-input.ts) and proves the wallet is theirs.
 */

const inputClass =
  "w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none placeholder:text-zinc-400 focus:border-zinc-500 focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50 dark:focus:border-zinc-400 dark:focus-visible:ring-zinc-500 dark:focus-visible:ring-offset-zinc-950";

const labelClass = "text-xs uppercase tracking-widest text-zinc-500 dark:text-zinc-400";

const hintClass = "text-xs text-zinc-500 dark:text-zinc-400";

const errorClass = "text-xs text-red-600 dark:text-red-400";

const choiceClass =
  "inline-flex cursor-pointer items-center gap-2 rounded-full border border-zinc-300 px-3 py-1.5 text-xs uppercase tracking-widest text-zinc-500 transition-all duration-150 ease-out select-none hover:border-zinc-400 peer-checked:border-accent peer-checked:text-zinc-900 peer-focus-visible:ring-2 peer-focus-visible:ring-zinc-400 peer-focus-visible:ring-offset-2 peer-focus-visible:outline-none dark:border-zinc-700 dark:text-zinc-400 dark:hover:border-zinc-600 dark:peer-checked:border-accent dark:peer-checked:text-zinc-50 dark:peer-focus-visible:ring-offset-zinc-950";

/**
 * Suggested categories per direction. The chip label is what gets stored —
 * in the UI language it was picked in — because a category is the user's
 * own word for the movement, not interface chrome to translate later.
 */
const SUGGESTIONS: Record<TransactionType, DictKey[]> = {
  in: [
    "wallet.suggest.gig",
    "wallet.suggest.salary",
    "wallet.suggest.transfer",
    "wallet.suggest.other",
  ],
  out: [
    "wallet.suggest.food",
    "wallet.suggest.transport",
    "wallet.suggest.coffee",
    "wallet.suggest.shopping",
    "wallet.suggest.bills",
    "wallet.suggest.other",
  ],
};

export function TransactionForm({
  wallets,
  today,
}: {
  wallets: Wallet[];
  /** Today in Asia/Jakarta, from the server, so the default day is WIB. */
  today: string;
}) {
  const { locale, t } = useLanguage();
  const [state, formAction, pending] = useActionState(
    createTransaction,
    EMPTY_TRANSACTION_FORM_STATE,
  );
  const errors = state.errors;

  const [type, setType] = useState<TransactionType>("out");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("");
  const [occurredOn, setOccurredOn] = useState(today);

  return (
    <form action={formAction} className="flex flex-col gap-8">
      {errors.form ? <p className={errorClass}>{errors.form}</p> : null}

      <div className="flex flex-col gap-3">
        <span className={labelClass}>{t("wallet.form.type")}</span>
        <input type="hidden" name="type" value={type} />
        <div
          role="group"
          aria-label={t("wallet.form.type")}
          className="flex w-fit items-center rounded-md border border-zinc-300 dark:border-zinc-700"
        >
          {(["in", "out"] as const).map((option) => {
            const active = option === type;
            return (
              <button
                key={option}
                type="button"
                onClick={() => setType(option)}
                aria-pressed={active}
                className={
                  active
                    ? "rounded-[5px] bg-accent px-4 py-1.5 text-xs font-medium uppercase tracking-widest text-white dark:text-zinc-950"
                    : "rounded-[5px] px-4 py-1.5 text-xs uppercase tracking-widest text-zinc-500 transition-colors hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
                }
              >
                {t(option === "in" ? "wallet.form.typeIn" : "wallet.form.typeOut")}
              </button>
            );
          })}
        </div>
        {errors.type ? <p className={errorClass}>{errors.type}</p> : null}
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="amount" className={labelClass}>
          {t("wallet.form.amount")}
        </label>
        <div className="flex items-baseline gap-2 sm:max-w-[16rem]">
          <span aria-hidden="true" className="font-mono text-sm text-zinc-500 dark:text-zinc-400">
            Rp
          </span>
          <input
            id="amount"
            name="amount"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            required
            value={amount}
            onChange={(event) => setAmount(groupRupiahInput(event.target.value))}
            placeholder={t("wallet.form.amountPlaceholder")}
            className={`${inputClass} font-mono`}
          />
        </div>
        <p className={hintClass}>{t("wallet.form.amountHint")}</p>
        {errors.amount ? <p className={errorClass}>{errors.amount}</p> : null}
      </div>

      <fieldset className="flex flex-col gap-3">
        <legend className={labelClass}>{t("wallet.form.wallet")}</legend>
        <div className="flex flex-wrap gap-2">
          {wallets.map((wallet, index) => (
            <label key={wallet.id}>
              <input
                type="radio"
                name="wallet_id"
                value={wallet.id}
                defaultChecked={index === 0}
                className="peer sr-only"
              />
              <span className={choiceClass}>{wallet.name}</span>
            </label>
          ))}
        </div>
        {errors.walletId ? (
          <p className={errorClass}>{errors.walletId}</p>
        ) : null}
      </fieldset>

      <div className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-4">
          <label htmlFor="category" className={labelClass}>
            {t("wallet.form.category")}
          </label>
          <span className={hintClass}>{t("form.optional")}</span>
        </div>
        <input
          id="category"
          name="category"
          type="text"
          autoComplete="off"
          maxLength={TRANSACTION_CATEGORY_MAX_LENGTH}
          value={category}
          onChange={(event) => setCategory(event.target.value)}
          placeholder={t("wallet.form.categoryPlaceholder")}
          className={`${inputClass} sm:max-w-sm`}
        />
        <div className="flex flex-wrap gap-2 pt-1">
          {SUGGESTIONS[type].map((key) => {
            const label = t(key);
            const active = category === label;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setCategory(active ? "" : label)}
                aria-pressed={active}
                className={
                  active
                    ? "inline-flex items-center rounded-full border border-accent px-3 py-1.5 text-xs uppercase tracking-widest text-zinc-900 transition-all duration-150 ease-out dark:text-zinc-50"
                    : "inline-flex items-center rounded-full border border-zinc-300 px-3 py-1.5 text-xs uppercase tracking-widest text-zinc-500 transition-all duration-150 ease-out hover:border-zinc-400 dark:border-zinc-700 dark:text-zinc-400 dark:hover:border-zinc-600"
                }
              >
                {label}
              </button>
            );
          })}
        </div>
        {errors.category ? (
          <p className={errorClass}>{errors.category}</p>
        ) : null}
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-4">
          <label htmlFor="note" className={labelClass}>
            {t("wallet.form.note")}
          </label>
          <span className={hintClass}>{t("form.optional")}</span>
        </div>
        <input
          id="note"
          name="note"
          type="text"
          autoComplete="off"
          maxLength={TRANSACTION_NOTE_MAX_LENGTH}
          placeholder={t("wallet.form.notePlaceholder")}
          className={inputClass}
        />
        {errors.note ? <p className={errorClass}>{errors.note}</p> : null}
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="occurred_on" className={labelClass}>
          {t("form.day")}
        </label>
        <input
          id="occurred_on"
          name="occurred_on"
          type="date"
          required
          value={occurredOn}
          onChange={(event) => setOccurredOn(event.target.value)}
          className={`${inputClass} sm:max-w-[12rem]`}
        />
        <p className={hintClass}>{formatHumanDay(occurredOn, locale)}</p>
        {errors.occurredOn ? (
          <p className={errorClass}>{errors.occurredOn}</p>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={pending}
          aria-busy={pending}
          className="btn-lift rounded-md bg-zinc-900 px-4 py-2.5 text-sm font-medium text-zinc-50 transition-colors hover:bg-zinc-800 disabled:opacity-60 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          {pending ? t("form.saving") : t("wallet.new.submit")}
        </button>
        <Link
          href="/app/wallet"
          className="text-xs uppercase tracking-widest text-zinc-500 underline-offset-4 hover:underline dark:text-zinc-400"
        >
          {t("wallet.back")}
        </Link>
        <span
          role="status"
          aria-live="polite"
          className="text-xs text-zinc-500 dark:text-zinc-400"
        >
          {pending ? t("form.savingNote") : ""}
        </span>
      </div>
    </form>
  );
}
