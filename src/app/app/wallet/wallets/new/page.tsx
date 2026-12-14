import { WalletForm } from "@/components/wallet-form";
import { requireUser } from "@/lib/auth";
import { getLocale } from "@/lib/get-locale";
import { t } from "@/lib/i18n";

export async function generateMetadata() {
  const locale = await getLocale();
  return { title: t(locale, "wallet.walletsNew.title") };
}

/**
 * Add one place money sits. The opening balance is what is in it now;
 * nothing is seeded or suggested — the name and the number are the user's.
 */
export default async function NewWalletPage() {
  await requireUser();
  const locale = await getLocale();

  return (
    <main className="anim-page mx-auto flex w-full max-w-3xl flex-1 flex-col px-6 py-12 sm:px-8">
      <header className="pb-10">
        <p className="text-xs uppercase tracking-[0.25em] text-zinc-500 dark:text-zinc-400">
          {t(locale, "wallet.walletsNew.overline")}
        </p>
        <h1 className="mt-4 text-4xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
          {t(locale, "wallet.walletsNew.heading")}
        </h1>
        <p className="mt-3 max-w-md text-sm leading-6 text-zinc-600 dark:text-zinc-400">
          {t(locale, "wallet.walletsNew.intro")}
        </p>
      </header>

      <WalletForm />
    </main>
  );
}
