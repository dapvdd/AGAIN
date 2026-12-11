import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getLocale } from "@/lib/get-locale";
import { t } from "@/lib/i18n";
import { LanguageToggle } from "@/components/language-toggle";
import { LoginForm } from "./login-form";

export async function generateMetadata() {
  const locale = await getLocale();
  return { title: t(locale, "auth.signIn") };
}

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) {
    redirect("/app");
  }

  const locale = await getLocale();

  return (
    <main className="flex min-h-dvh w-full flex-col md:flex-row">
      {/* The swordsman, full height on a desktop: the one place in the app
          where an illustration takes the whole wall. On a phone the image is
          a short banner on top and the form follows below. The headline sits
          over the snowfield at the bottom left, where the image is lightest;
          the scrim underneath is only there so the white type holds on the
          darker parts of the ink. */}
      <section className="relative h-[40vh] shrink-0 overflow-hidden md:h-auto md:w-[57%]">
        <Image
          src="/images/login-hero.jpg"
          alt=""
          fill
          priority
          sizes="(max-width: 768px) 100vw, 57vw"
          className="anim-ken-burns object-cover object-center"
        />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 via-black/25 to-transparent px-6 pb-8 pt-24 md:px-10 md:pb-12">
          <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-white/80">
            {t(locale, "auth.heroOverline")}
          </p>
          <h1 className="mt-3 max-w-md text-4xl font-semibold leading-[1.1] tracking-tight text-white sm:text-[56px] sm:leading-[60px]">
            If today fails, start <span className="text-[#8fcea8]">AGAIN.</span>
          </h1>
        </div>
      </section>

      {/* The form: warm paper, one narrow column, no card. The sign-in logic
          lives in LoginForm and is unchanged — only the room around it is. */}
      <section className="flex flex-1 items-center justify-center px-6 py-12 sm:px-10">
        <div className="anim-page w-full max-w-sm">
          <Link
            href="/"
            className="flex items-center gap-2.5 text-sm font-semibold uppercase tracking-[0.3em] text-zinc-500 transition-colors hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
          >
            <span aria-hidden="true" className="h-2 w-2 rounded-full bg-accent" />
            Again
          </Link>
          <h2 className="mt-6 text-3xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
            {t(locale, "auth.signInTitle")}
          </h2>
          <p className="mt-2 text-sm leading-6 text-zinc-600 dark:text-zinc-400">
            {t(locale, "auth.signInSubtitle")}
          </p>

          <div className="mt-8">
            <Suspense>
              <LoginForm />
            </Suspense>
          </div>

          <div className="mt-8 flex justify-center">
            <LanguageToggle />
          </div>
        </div>
      </section>
    </main>
  );
}
