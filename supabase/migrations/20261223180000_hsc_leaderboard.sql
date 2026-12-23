-- HSC Question Bank · leaderboard. NOT run yet: run once in the RecallHSC project (SQL Editor) after 20261223000000_hsc_question_bank.sql.
-- One new table and one new function. hsc_bank and everything RecallHSC uses are unchanged. Safe to run twice.
-- Each account writes only its own counts; nobody can read the table except their own row. hsc_leaderboard() gives signed-in
-- people a partly hidden email, a rank and a count: never a whole email or a user id.
create table if not exists public.hsc_board (
  user_id    uuid        primary key default auth.uid() references auth.users (id) on delete cascade,
  counts     jsonb       not null default '{}'::jsonb,
  hidden     boolean     not null default false,
  updated_at timestamptz not null default now(),
  constraint hsc_board_object check (jsonb_typeof(counts) = 'object'),
  constraint hsc_board_size   check (octet_length(counts::text) <= 400)
);
comment on table public.hsc_board is 'HSC Question Bank: how many questions an account has ticked off, by subject.';
revoke all on public.hsc_board from public, anon;
grant select, insert, update, delete on public.hsc_board to authenticated;
alter table public.hsc_board enable row level security;
drop policy if exists hsc_board_own on public.hsc_board;
create policy hsc_board_own on public.hsc_board for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create or replace function public.hsc_leaderboard() returns jsonb language sql stable security definer set search_path = '' as $$
  with caps(k, cap) as (values ('all', 45000), ('maths', 12000), ('physics', 9000), ('chem', 13000), ('bio', 6000), ('english', 2000), ('quant', 2500)),
  n as (
    select c.k, b.user_id, least(c.cap, (b.counts ->> c.k)::int) as n
    from public.hsc_board b cross join caps c
    where not b.hidden and (b.counts ->> c.k) ~ '^[0-9]{1,6}$' and auth.uid() is not null
  ),
  r as (select k, user_id, n, rank() over (partition by k order by n desc) as rank, row_number() over (partition by k order by n desc, user_id) as pos from n where n > 0),
  s as (
    select r.k, r.n, r.rank, r.pos, r.user_id = auth.uid() as me,
      left(split_part(u.email, '@', 1), case when length(split_part(u.email, '@', 1)) > 3 then 2 else 1 end) || '•••@' || left(split_part(u.email, '@', 2), 1) || '•••' as who
    from r join auth.users u on u.id = r.user_id
    where r.pos <= 50 or r.user_id = auth.uid()
  )
  select coalesce(jsonb_object_agg(k, l), '{}'::jsonb) from (select k, jsonb_agg(jsonb_build_object('rank', rank, 'who', who, 'n', n, 'me', me) order by pos) as l from s group by k) t;
$$;
revoke execute on function public.hsc_leaderboard() from public, anon;
grant  execute on function public.hsc_leaderboard() to authenticated;
