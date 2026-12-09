import type { Metadata } from "next";
import { Instrument_Sans, Spline_Sans_Mono } from "next/font/google";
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

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${instrumentSans.variable} ${splineSansMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
