-- HSC Question Bank · sync. Run once in the RecallHSC project (Supabase dashboard > SQL Editor > New query > Run).
-- One new table; nothing that RecallHSC uses is changed. Safe to run twice.
-- Each account has at most three rows: marks (ticks and flags), notes (typed answers, filled blanks, highlights, lessons done)
-- and aural (scores). Row Level Security: an account can only ever see and change its own rows.
create table if not exists public.hsc_bank (
  user_id    uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  kind       text        not null,
  data       jsonb       not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, kind),
  constraint hsc_bank_kind   check (kind in ('marks', 'notes', 'aural')),
  constraint hsc_bank_object check (jsonb_typeof(data) = 'object'),
  constraint hsc_bank_size   check (octet_length(data::text) <= 4000000)
);
comment on table public.hsc_bank is 'HSC Question Bank: one account''s ticks, notes and aural scores.';

create or replace function public.hsc_bank_touch() returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and new.user_id is distinct from old.user_id then
    raise exception 'user_id cannot be changed' using errcode = '42501';
  end if;
  new.updated_at := now();
  return new;
end;
$$;
revoke execute on function public.hsc_bank_touch() from public, anon, authenticated;
drop trigger if exists hsc_bank_touch on public.hsc_bank;
create trigger hsc_bank_touch before insert or update on public.hsc_bank for each row execute function public.hsc_bank_touch();

revoke all on public.hsc_bank from public, anon;
grant select, insert, update, delete on public.hsc_bank to authenticated;
alter table public.hsc_bank enable row level security;
alter table public.hsc_bank force  row level security;
drop policy if exists hsc_bank_select_own on public.hsc_bank;
drop policy if exists hsc_bank_insert_own on public.hsc_bank;
drop policy if exists hsc_bank_update_own on public.hsc_bank;
drop policy if exists hsc_bank_delete_own on public.hsc_bank;
create policy hsc_bank_select_own on public.hsc_bank for select to authenticated using ((select auth.uid()) = user_id);
create policy hsc_bank_insert_own on public.hsc_bank for insert to authenticated with check ((select auth.uid()) = user_id);
create policy hsc_bank_update_own on public.hsc_bank for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy hsc_bank_delete_own on public.hsc_bank for delete to authenticated using ((select auth.uid()) = user_id);
