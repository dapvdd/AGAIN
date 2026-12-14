"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { deleteTransaction, deleteWallet } from "@/app/actions/wallet";
import { useLanguage } from "@/components/language-provider";
import type { DictKey } from "@/lib/i18n";

/**
 * Deleting is a one-way door, so it asks first — the same inline question
 * the log delete asks, no dialog. A wallet's question names the consequence
 * out loud: its transactions go with it. Submitting the form runs the
 * Server Action, which is where the session and RLS are checked.
 */

export function DeleteWallet({ walletId }: { walletId: string }) {
  return (
    <ArmedDelete
      action={deleteWallet}
      fieldName="wallet_id"
      id={walletId}
      confirmKey="wallet.deleteWalletConfirm"
    />
  );
}

export function DeleteTransaction({ transactionId }: { transactionId: string }) {
  return (
    <ArmedDelete
      action={deleteTransaction}
      fieldName="transaction_id"
      id={transactionId}
      confirmKey="wallet.deleteTransactionConfirm"
    />
  );
}

function ArmedDelete({
  action,
  fieldName,
  id,
  confirmKey,
}: {
  action: (formData: FormData) => Promise<void>;
  fieldName: string;
  id: string;
  confirmKey: DictKey;
}) {
  const { t } = useLanguage();
  const [armed, setArmed] = useState(false);

  if (!armed) {
    return (
      <button
        type="button"
        onClick={() => setArmed(true)}
        className="text-xs uppercase tracking-widest text-zinc-500 underline-offset-4 hover:underline dark:text-zinc-400"
      >
        {t("wallet.delete")}
      </button>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-4">
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        {t(confirmKey)}
      </p>
      <form action={action} className="flex items-center gap-4">
        <input type="hidden" name={fieldName} value={id} />
        <ConfirmDeleteButton />
        <button
          type="button"
          onClick={() => setArmed(false)}
          className="text-xs uppercase tracking-widest text-zinc-500 underline-offset-4 hover:underline dark:text-zinc-400"
        >
          {t("wallet.keepIt")}
        </button>
      </form>
    </div>
  );
}

function ConfirmDeleteButton() {
  const { pending } = useFormStatus();
  const { t } = useLanguage();

  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      className="text-xs uppercase tracking-widest text-red-600 underline-offset-4 hover:underline disabled:opacity-60 dark:text-red-400"
    >
      {pending ? t("wallet.deleting") : t("wallet.deleteYes")}
    </button>
  );
}
