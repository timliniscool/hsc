-- HSC Question Bank · usernames, schools and emoji on the leaderboard. Run in the RecallHSC project (SQL Editor), after 20261223180000_hsc_leaderboard.sql.
-- Three optional columns on hsc_board and a new version of hsc_leaderboard(); no row is changed. Safe to run twice.
-- An account can still only read and write its own row (the policy on the table is unchanged). A username takes the place of the partly hidden email.
alter table public.hsc_board add column if not exists name text, add column if not exists school text, add column if not exists icon text;
alter table public.hsc_board drop constraint if exists hsc_board_name, drop constraint if exists hsc_board_school, drop constraint if exists hsc_board_icon;
alter table public.hsc_board
  add constraint hsc_board_name   check (name   ~ '^[A-Za-z0-9][A-Za-z0-9 ._-]{0,18}[A-Za-z0-9]$'),
  add constraint hsc_board_school check (length(school) between 2 and 50 and school !~ '[<>@[:cntrl:]]' and school = btrim(school)),
  add constraint hsc_board_icon   check (length(icon) between 1 and 16 and icon !~ '[A-Za-z0-9[:space:][:cntrl:]<>&"''/\\]');
create unique index if not exists hsc_board_name_once on public.hsc_board (lower(name));

create or replace function public.hsc_leaderboard() returns jsonb language sql stable security definer set search_path = '' as $$
  with caps(k, cap) as (values ('all', 45000), ('maths', 12000), ('physics', 9000), ('chem', 13000), ('bio', 6000), ('english', 2000), ('quant', 2500)),
  n as (
    select c.k, b.user_id, least(c.cap, (b.counts ->> c.k)::int) as n
    from public.hsc_board b cross join caps c
    where not b.hidden and (b.counts ->> c.k) ~ '^[0-9]{1,6}$' and auth.uid() is not null
  ),
  r as (select k, user_id, n, rank() over (partition by k order by n desc) as rank, row_number() over (partition by k order by n desc, user_id) as pos from n where n > 0),
  s as (
    select r.k, r.n, r.rank, r.pos, r.user_id = auth.uid() as me, b.school, b.icon,
      coalesce(b.name, left(split_part(u.email, '@', 1), case when length(split_part(u.email, '@', 1)) > 3 then 2 else 1 end) || '•••@' || left(split_part(u.email, '@', 2), 1) || '•••') as who
    from r join auth.users u on u.id = r.user_id join public.hsc_board b on b.user_id = r.user_id
    where r.pos <= 50 or r.user_id = auth.uid()
  )
  select coalesce(jsonb_object_agg(k, l), '{}'::jsonb) from (select k, jsonb_agg(jsonb_build_object('rank', rank, 'who', who, 'n', n, 'me', me, 'school', school, 'icon', icon) order by pos) as l from s group by k) t;
$$;
revoke execute on function public.hsc_leaderboard() from public, anon;
grant  execute on function public.hsc_leaderboard() to authenticated;
