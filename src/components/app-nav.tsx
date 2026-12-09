"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/app", label: "Logs" },
  { href: "/app/history", label: "History" },
  { href: "/app/search", label: "Search" },
  { href: "/app/insights", label: "Insights" },
  { href: "/app/dashboard", label: "Consistency" },
  { href: "/app/categories", label: "Categories" },
] as const;

const idleClass =
  "nav-link text-xs uppercase tracking-widest text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100";

const activeClass =
  "nav-link nav-link-active text-xs uppercase tracking-widest text-accent";

/**
 * The ways into the archive: by time, by calendar, by words, and measured —
 * plus the labels that organise it, which is the one section you maintain
 * rather than read. Nothing here fetches: the only reason this is a client
 * component is to mark where you already are.
 */
export function AppNav() {
  const pathname = usePathname();

  return (
    // Wraps rather than overflowing: five sections plus a wordmark and a
    // sign-out will not fit a narrow phone on one line.
    <nav aria-label="Sections" className="flex flex-wrap items-center gap-x-2.5 sm:gap-x-3">
      {ITEMS.map((item) => {
        // /app is the list, so it must not light up for /app/history.
        const active =
          item.href === "/app"
            ? pathname === item.href
            : pathname.startsWith(item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={active ? activeClass : idleClass}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
