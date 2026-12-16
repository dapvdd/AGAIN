-- AGAIN — Export: the archive now includes the money tables.
--
-- Extends export_archive() so "take your data out" covers wallets and
-- transactions, not only logs. The shape is additive: consumers of the old
-- document (which read `logs`) keep working; `wallets` and
-- `wallet_transactions` are new keys.
--
-- Both money tables are read with an explicit owner filter, the same rule
-- the logs half has always applied: the function is SECURITY DEFINER, so it
-- must not lean on RLS alone.
--
-- The money tables may not exist yet (20261214000100 not applied). to_regclass
-- guards keep the export working in every migration state: absent tables are
-- an empty array, which is the truth — there is nothing to export.
--
-- Idempotent like every migration here: create or replace, re-runnable.

create or replace function public.export_archive()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  result jsonb;
begin
  select jsonb_build_object(
    'exported_at', now(),
    'user_id', (select auth.uid()),
    'logs', (
      select coalesce(jsonb_agg(log_entry order by logged_on desc, created_at desc), '[]'::jsonb)
      from (
        select
          l.id,
          l.logged_on,
          l.pillar,
          l.title,
          l.body,
          l.created_at,
          l.updated_at,
          (
            select coalesce(jsonb_agg(jsonb_build_object(
              'id', c.id, 'name', c.name
            ) order by c.name), '[]'::jsonb)
            from public.log_categories lc
            join public.categories c on c.id = lc.category_id
            where lc.log_id = l.id
          ) as categories
        from public.logs l
        where l.user_id = (select auth.uid())
      ) as log_entry
    ),
    'wallets', case
      when to_regclass('public.wallets') is null then '[]'::jsonb
      else (
        select coalesce(jsonb_agg(w order by sort_order, created_at), '[]'::jsonb)
        from (
          select w.id, w.name, w.kind, w.opening_balance, w.sort_order, w.created_at
          from public.wallets w
          where w.user_id = (select auth.uid())
        ) w
      )
    end,
    'wallet_transactions', case
      when to_regclass('public.wallet_transactions') is null then '[]'::jsonb
      else (
        select coalesce(jsonb_agg(tx order by occurred_on desc, created_at desc), '[]'::jsonb)
        from (
          select tx.id, tx.wallet_id, tx.type, tx.amount, tx.category,
                 tx.note, tx.occurred_on, tx.created_at
          from public.wallet_transactions tx
          where tx.user_id = (select auth.uid())
        ) tx
      )
    end
  ) into result;

  return result;
end;
$$;

-- The original grant survives create-or-replace, restated for a project that
-- somehow lost it: without it authenticated cannot call the function at all.
grant execute on function public.export_archive() to authenticated;
