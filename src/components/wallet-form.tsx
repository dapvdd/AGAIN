"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { createWallet } from "@/app/actions/wallet";
import { useLanguage } from "@/components/language-provider";
import type { DictKey } from "@/lib/i18n";
import {
  EMPTY_WALLET_FORM_STATE,
  WALLET_KINDS,
  WALLET_NAME_MAX_LENGTH,
  groupRupiahInput,
} from "@/lib/wallet-input";

/**
 * A new place for money. The name is the user's own word for it — never
 * translated, never seeded — and the opening balance is what is in it now.
 * Nothing is created until the user presses save.
 */

const inputClass =
  "w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none placeholder:text-zinc-400 focus:border-zinc-500 focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50 dark:focus:border-zinc-400 dark:focus-visible:ring-zinc-500 dark:focus-visible:ring-offset-zinc-950";

const labelClass = "text-xs uppercase tracking-widest text-zinc-500 dark:text-zinc-400";

const hintClass = "text-xs text-zinc-500 dark:text-zinc-400";

const errorClass = "text-xs text-red-600 dark:text-red-400";

const choiceClass =
  "inline-flex cursor-pointer items-center gap-2 rounded-full border border-zinc-300 px-3 py-1.5 text-xs uppercase tracking-widest text-zinc-500 transition-all duration-150 ease-out select-none hover:border-zinc-400 peer-checked:border-accent peer-checked:text-zinc-900 peer-focus-visible:ring-2 peer-focus-visible:ring-zinc-400 peer-focus-visible:ring-offset-2 peer-focus-visible:outline-none dark:border-zinc-700 dark:text-zinc-400 dark:hover:border-zinc-600 dark:peer-checked:border-accent dark:peer-checked:text-zinc-50 dark:peer-focus-visible:ring-offset-zinc-950";

const KIND_LABEL_KEYS: Record<string, DictKey> = {
  cash: "wallet.kind.cash",
  bank: "wallet.kind.bank",
  ewallet: "wallet.kind.ewallet",
  other: "wallet.kind.other",
};

export function WalletForm() {
  const { t } = useLanguage();
  const [state, formAction, pending] = useActionState(
    createWallet,
    EMPTY_WALLET_FORM_STATE,
  );
  const errors = state.errors;
  const [openingBalance, setOpeningBalance] = useState("");

  return (
    <form action={formAction} className="flex flex-col gap-8">
      {errors.form ? <p className={errorClass}>{errors.form}</p> : null}

      <div className="flex flex-col gap-2">
        <label htmlFor="name" className={labelClass}>
          {t("wallet.form.name")}
        </label>
        <input
          id="name"
          name="name"
          type="text"
          autoComplete="off"
          required
          maxLength={WALLET_NAME_MAX_LENGTH}
          placeholder={t("wallet.form.namePlaceholder")}
          className={`${inputClass} sm:max-w-sm`}
        />
        {errors.name ? <p className={errorClass}>{errors.name}</p> : null}
      </div>

      <fieldset className="flex flex-col gap-3">
        <legend className={labelClass}>{t("wallet.form.kind")}</legend>
        <div className="flex flex-wrap gap-2">
          {WALLET_KINDS.map((kind) => (
            <label key={kind}>
              <input
                type="radio"
                name="kind"
                value={kind}
                defaultChecked={kind === "cash"}
                className="peer sr-only"
              />
              <span className={choiceClass}>{t(KIND_LABEL_KEYS[kind])}</span>
            </label>
          ))}
        </div>
        {errors.kind ? <p className={errorClass}>{errors.kind}</p> : null}
      </fieldset>

      <div className="flex flex-col gap-2">
        <label htmlFor="opening_balance" className={labelClass}>
          {t("wallet.form.openingBalance")}
        </label>
        <div className="flex items-baseline gap-2 sm:max-w-[16rem]">
          <span
            aria-hidden="true"
            className="font-mono text-sm text-zinc-500 dark:text-zinc-400"
          >
            Rp
          </span>
          <input
            id="opening_balance"
            name="opening_balance"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            value={openingBalance}
            onChange={(event) =>
              setOpeningBalance(groupRupiahInput(event.target.value))
            }
            placeholder="0"
            className={`${inputClass} font-mono`}
          />
        </div>
        <p className={hintClass}>{t("wallet.form.openingHint")}</p>
        {errors.openingBalance ? (
          <p className={errorClass}>{errors.openingBalance}</p>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={pending}
          aria-busy={pending}
          className="btn-lift rounded-md bg-zinc-900 px-4 py-2.5 text-sm font-medium text-zinc-50 transition-colors hover:bg-zinc-800 disabled:opacity-60 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          {pending ? t("form.saving") : t("wallet.walletsNew.submit")}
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
