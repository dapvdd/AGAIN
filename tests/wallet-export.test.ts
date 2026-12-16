import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * The wallet export migration is proven structurally: the pieces the app
 * depends on are grep-checkable facts about the SQL, and the parts that need
 * a live database (which this suite refuses to fake) stay covered by the
 * gated RLS integration test.
 */
const SQL = readFileSync(
  join(import.meta.dirname, "..", "supabase", "migrations", "20261216000100_wallet_export.sql"),
  "utf8",
);

describe("wallet export migration", () => {
  it("replaces the same function the app calls", () => {
    expect(SQL).toContain("create or replace function public.export_archive()");
  });

  it("exports the two money tables with explicit owner filters", () => {
    expect(SQL).toMatch(/from public\.wallets w\s+where w\.user_id = \(select auth\.uid\(\)\)/);
    expect(SQL).toMatch(
      /from public\.wallet_transactions tx\s+where tx\.user_id = \(select auth\.uid\(\)\)/,
    );
  });

  it("stays honest when the wallets migration has not run", () => {
    expect(SQL).toContain("to_regclass('public.wallets') is null");
    expect(SQL).toContain("to_regclass('public.wallet_transactions') is null");
  });

  it("keeps the security definer boundary and the execute grant", () => {
    expect(SQL).toContain("security definer");
    expect(SQL).toContain("grant execute on function public.export_archive() to authenticated");
  });

  it("does not grant the money tables to anon", () => {
    expect(SQL.includes("grant") && /grant[^;]*\banon\b/.test(SQL)).toBe(false);
  });
});
