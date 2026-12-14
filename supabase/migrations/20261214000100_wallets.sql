-- AGAIN — Wallet ("Dompet"): where the money sits, and how it moves.
-- Builds on the core domain schema. Nothing here modifies existing tables:
-- this file only adds the two user-owned money tables.
--
-- Like every migration in this repository, it is idempotent: re-running it
-- must be a no-op. Run it once in the Supabase SQL Editor.
--
-- Amounts are whole rupiah (bigint, no decimals). A wallet's balance is
-- derived, never stored: opening_balance plus its 'in' transactions minus
-- its 'out' transactions, so the number on screen can always be explained
-- by the rows beneath it.

-- ---------------------------------------------------------------------------
-- wallets
-- ---------------------------------------------------------------------------
-- One row per place money sits: cash, a bank account, an e-wallet.
-- Ownership is tied to auth.users, not to a client-supplied value: the
-- set_user_id trigger below overwrites user_id on insert, and the RLS
-- policies constrain every other statement.

create table if not exists public.wallets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  constraint wallets_name_length check (char_length(name) between 1 and 40),
  kind text not null,
  constraint wallets_kind_known check (kind in ('cash', 'bank', 'ewallet', 'other')),
  -- What was in the wallet when it was added. The UI validates >= 0; the
  -- column itself accepts any bigint so a correction is never refused by
  -- the schema.
  opening_balance bigint not null default 0,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- wallet_transactions
-- ---------------------------------------------------------------------------
-- One movement of money into or out of one wallet, on one calendar day.
-- amount is always positive; direction lives in `type`, so a sign can never
-- disagree with the label. occurred_on is the day being recorded (the
-- tracker reasons in days); created_at orders entries within a day.

create table if not exists public.wallet_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  wallet_id uuid not null references public.wallets (id) on delete cascade,
  type text not null,
  constraint wallet_transactions_type_known check (type in ('in', 'out')),
  amount bigint not null,
  constraint wallet_transactions_amount_positive check (amount > 0),
  category text,
  constraint wallet_transactions_category_length
    check (category is null or char_length(category) <= 40),
  note text,
  constraint wallet_transactions_note_length
    check (note is null or char_length(note) <= 200),
  occurred_on date not null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- indexes
-- ---------------------------------------------------------------------------

-- The primary read: one user's movements, newest day first.
create index if not exists wallet_transactions_user_occurred_on_idx
  on public.wallet_transactions (user_id, occurred_on desc, created_at desc);

-- Per-wallet balance derivation and the delete cascade's lookup.
create index if not exists wallet_transactions_wallet_id_idx
  on public.wallet_transactions (wallet_id);

-- The wallet list itself, in the order the user arranged it.
create index if not exists wallets_user_sort_idx
  on public.wallets (user_id, sort_order, created_at);

-- ---------------------------------------------------------------------------
-- row level security
-- ---------------------------------------------------------------------------
-- RLS is the security boundary. The application connects with the anon key
-- and the user's JWT, so every statement is evaluated as `authenticated`
-- under these policies. The service-role key is never used: it would bypass
-- RLS entirely.

alter table public.wallets enable row level security;
alter table public.wallet_transactions enable row level security;

-- ---------------------------------------------------------------------------
-- policies: wallets
-- ---------------------------------------------------------------------------

drop policy if exists "wallets_select_own" on public.wallets;
create policy "wallets_select_own"
  on public.wallets
  for select
  using ((select auth.uid()) = user_id);

drop policy if exists "wallets_insert_own" on public.wallets;
create policy "wallets_insert_own"
  on public.wallets
  for insert
  with check ((select auth.uid()) = user_id);

-- WITH CHECK is stated explicitly as well as USING: USING decides which
-- existing rows may be updated, WITH CHECK decides what they may be changed
-- into, which is what blocks repointing user_id at another user.
drop policy if exists "wallets_update_own" on public.wallets;
create policy "wallets_update_own"
  on public.wallets
  for update
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "wallets_delete_own" on public.wallets;
create policy "wallets_delete_own"
  on public.wallets
  for delete
  using ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------------
-- policies: wallet_transactions
-- ---------------------------------------------------------------------------
-- Both ownership facts must hold: the row's user_id is the caller, AND the
-- wallet it points at belongs to the caller. Checking user_id alone would
-- let a user attach a transaction to somebody else's wallet — the foreign
-- key only proves the wallet exists. The exists() is additionally filtered
-- by the RLS on wallets, so breaking this requires weakening two policies
-- at once.

drop policy if exists "wallet_transactions_select_own" on public.wallet_transactions;
create policy "wallet_transactions_select_own"
  on public.wallet_transactions
  for select
  using ((select auth.uid()) = user_id);

drop policy if exists "wallet_transactions_insert_own" on public.wallet_transactions;
create policy "wallet_transactions_insert_own"
  on public.wallet_transactions
  for insert
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.wallets w
      where w.id = wallet_transactions.wallet_id
        and w.user_id = (select auth.uid())
    )
  );

drop policy if exists "wallet_transactions_update_own" on public.wallet_transactions;
create policy "wallet_transactions_update_own"
  on public.wallet_transactions
  for update
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.wallets w
      where w.id = wallet_transactions.wallet_id
        and w.user_id = (select auth.uid())
    )
  );

drop policy if exists "wallet_transactions_delete_own" on public.wallet_transactions;
create policy "wallet_transactions_delete_own"
  on public.wallet_transactions
  for delete
  using ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------------
-- ownership: set_user_id
-- ---------------------------------------------------------------------------
-- Reuses public.set_user_id() from the core domain migration: ownership is
-- assigned by the database from the request's JWT, never taken from the
-- request. An unauthenticated caller yields NULL, which the not-null
-- constraint rejects.

drop trigger if exists wallets_set_user_id on public.wallets;
create trigger wallets_set_user_id
  before insert on public.wallets
  for each row execute function public.set_user_id();

drop trigger if exists wallet_transactions_set_user_id on public.wallet_transactions;
create trigger wallet_transactions_set_user_id
  before insert on public.wallet_transactions
  for each row execute function public.set_user_id();

-- ---------------------------------------------------------------------------
-- privileges
-- ---------------------------------------------------------------------------
-- RLS decides *which rows* a role may touch. It does not grant the SQL
-- privilege to touch any. Supabase's default privileges hand broad table
-- grants to anon and authenticated, so the surface is restated here from a
-- known state: revoke everything first, then grant exactly the intended
-- operations.
--
-- anon is granted nothing. service_role is deliberately left untouched: it
-- bypasses RLS by design and the application never uses it.

revoke all on table public.wallets from anon, authenticated;
revoke all on table public.wallet_transactions from anon, authenticated;

-- Full CRUD, narrowed to the caller's own rows by the policies above.
grant select, insert, update, delete on table public.wallets to authenticated;
grant select, insert, update, delete on table public.wallet_transactions to authenticated;
