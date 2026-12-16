import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { SupabaseClient } from "@supabase/supabase-js";

const WALLET_COLUMNS =
  "id, user_id, name, kind, opening_balance, sort_order, created_at";
const TRANSACTION_COLUMNS =
  "id, user_id, wallet_id, type, amount, category, note, occurred_on, created_at";

/**
 * One read of a money table that may not exist yet. A "relation not found"
 * error is answered with an empty array — a project without the wallets
 * migration genuinely has no wallets to export — while any other error fails
 * the whole export, because a partial archive would be a silent lie.
 */
async function readMoneyTable(
  supabase: SupabaseClient,
  table: "wallets" | "wallet_transactions",
  columns: string,
): Promise<Record<string, unknown>[]> {
  const { data, error } = await supabase.from(table).select(columns);
  if (error !== null) {
    if (error.code === "PGRST205") {
      return [];
    }
    throw new Error(`The ${table} could not be read.`);
  }
  return (data ?? []) as unknown as Record<string, unknown>[];
}

/**
 * GET /api/export
 * Returns the user's entire archive as a JSON document. RLS already restricts
 * the query to the caller's own rows; the RPC is an additional defence and makes
 * the query a single round-trip rather than several. A user who has never
 * written anything gets `{"logs":[],"wallets":[],"wallet_transactions":[]}`.
 *
 * This is the "take your data out" path that the product's privacy promise
 * requires ("your data stays yours"). The same data can be backed up by
 * running the SQL in the export migrations manually; this is the in-app path.
 *
 * It answers 401 with JSON rather than redirecting to /login: the caller is
 * fetch(), and a redirect would hand it a login page with a 200 status.
 */
export async function GET() {
  const user = await getCurrentUser();

  if (user === null) {
    return NextResponse.json(
      { error: "Sign in to export your archive." },
      { status: 401 },
    );
  }

  try {
    const supabase = await createSupabaseServerClient();

    // Use the stored procedure if it exists (after migration is applied), falling
    // back to a direct query for pre-migration or self-hosted setups.
    const { data, error } = await supabase.rpc("export_archive").maybeSingle();

    if (!error && data !== null) {
      return NextResponse.json(data, {
        headers: {
          "Content-Disposition": `attachment; filename="again-archive-${user.id}.json"`,
          "Content-Type": "application/json",
        },
      });
    }

    // Fallback: direct query. Same RLS boundary, same result, a few more round
    // trips. Works against any Supabase project regardless of migration state.
    const { data: logs, error: logsError } = await supabase
      .from("logs")
      .select(
        "id, logged_on, pillar, title, body, created_at, updated_at, categories:log_categories(category_id, categories(id, name))",
      )
      .order("logged_on", { ascending: false })
      .order("created_at", { ascending: false });

    if (logsError) {
      return NextResponse.json(
        { error: "The archive could not be read." },
        { status: 500 },
      );
    }

    // The money tables are optional: on a project where the wallets migration
    // has not run, PostgREST answers "relation not found", and that state is
    // exported as an empty array — the truth — instead of failing the whole
    // document. RLS scopes both reads to the caller's rows.
    const [wallets, transactions] = await Promise.all([
      readMoneyTable(supabase, "wallets", WALLET_COLUMNS),
      readMoneyTable(supabase, "wallet_transactions", TRANSACTION_COLUMNS),
    ]);

    const archive = {
      exported_at: new Date().toISOString(),
      user_id: user.id,
      logs: (logs ?? []).map((log: Record<string, unknown>) => ({
        id: log.id,
        logged_on: log.logged_on,
        pillar: log.pillar,
        title: log.title,
        body: log.body,
        created_at: log.created_at,
        updated_at: log.updated_at,
        categories: (
          (log.categories as Array<{ categories: { id: string; name: string } }>) ?? []
        ).map((lc) => ({ id: lc.categories.id, name: lc.categories.name })),
      })),
      wallets,
      wallet_transactions: transactions,
    };

    return NextResponse.json(archive, {
      headers: {
        "Content-Disposition": `attachment; filename="again-archive-${user.id}.json"`,
        "Content-Type": "application/json",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "The archive could not be read." },
      { status: 500 },
    );
  }
}
