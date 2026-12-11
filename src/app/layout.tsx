import type { Metadata } from "next";
import { Instrument_Sans, Spline_Sans_Mono } from "next/font/google";
import { LanguageProvider } from "@/components/language-provider";
import { getLocale } from "@/lib/get-locale";
import "./globals.css";

/**
 * Instrument Sans for everything textual, Spline Sans Mono for dates and
 * numbers — the mockup's type system. Both load through next/font, so the
 * files are self-hosted at build time and the page never waits on a font
 * CDN; the system stack underneath is only a fallback.
 */
const instrumentSans = Instrument_Sans({
  variable: "--font-instrument-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const splineSansMono = Spline_Sans_Mono({
  variable: "--font-spline-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  title: {
    default: "AGAIN",
    template: "%s · AGAIN",
  },
  description: "If today fails, start AGAIN. A personal life tracker and searchable life archive.",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // The request's language, read from the cookie the toggle writes (or the
  // browser's Accept-Language on a first visit): the first paint already
  // speaks the right language, and the provider seeds every client component
  // underneath with the same one.
  const locale = await getLocale();

  return (
    <html
      lang={locale}
      className={`${instrumentSans.variable} ${splineSansMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <LanguageProvider initialLocale={locale}>{children}</LanguageProvider>
      </body>
    </html>
  );
}
