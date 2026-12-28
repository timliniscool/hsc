-- HSC Question Bank · reports on questions, and the admin's quick fixes. Run in the RecallHSC project (SQL Editor). Safe to run twice.
-- Anyone may send a report (hsc_report_add) and read the fixes and the log of admin actions. Reports, the password's hash and the admin's sessions can be
-- read by nobody directly. The password is set here only:  select public.hsc_admin_set('...');  it is kept as a bcrypt hash.
create table if not exists public.hsc_report (
  id bigint generated always as identity primary key, at timestamptz not null default now(),
  q text not null check (q ~ '^[0-9A-Za-z_-]{4,32}$'), sub text not null check (sub ~ '^[a-z]{2,12}$'),
  kind text not null check (kind in ('wrong', 'level')), level int check (level between 1 and 6), note text check (length(note) <= 300),
  constraint hsc_report_level check ((kind = 'level') = (level is not null)));
alter table public.hsc_report drop column if exists done; -- a report is deleted once it is dealt with: the log keeps what was done
create table if not exists public.hsc_fix (
  q text primary key check (q ~ '^[0-9A-Za-z_-]{4,32}$'), sub text not null check (sub ~ '^[a-z]{2,12}$'), down boolean not null default false, level int check (level between 1 and 6), at timestamptz not null default now());
create table if not exists public.hsc_admin_log (
  id bigint generated always as identity primary key, at timestamptz not null default now(), q text not null default '', sub text not null default '', action text not null, level int);
create table if not exists public.hsc_admin (one boolean primary key default true check (one), hash text not null, fails int not null default 0, until timestamptz);
create table if not exists public.hsc_admin_session (token text primary key, until timestamptz not null);
revoke all on public.hsc_report, public.hsc_fix, public.hsc_admin_log, public.hsc_admin, public.hsc_admin_session from public, anon, authenticated;
alter table public.hsc_report enable row level security; alter table public.hsc_fix enable row level security; alter table public.hsc_admin_log enable row level security;
alter table public.hsc_admin enable row level security; alter table public.hsc_admin_session enable row level security;
grant select on public.hsc_fix, public.hsc_admin_log to anon, authenticated;
drop policy if exists hsc_fix_read on public.hsc_fix; create policy hsc_fix_read on public.hsc_fix for select to anon, authenticated using (true);
drop policy if exists hsc_admin_log_read on public.hsc_admin_log; create policy hsc_admin_log_read on public.hsc_admin_log for select to anon, authenticated using (true);

create or replace function public.hsc_report_add(p_q text, p_sub text, p_kind text, p_level int, p_note text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.hsc_report where at > now() - interval '1 hour') >= 200 then raise exception 'busy'; end if;
  if (select count(*) from public.hsc_report where q = p_q) >= 25 then return; end if; -- enough people have said so
  insert into public.hsc_report (q, sub, kind, level, note) values (p_q, p_sub, p_kind, p_level, nullif(btrim(left(p_note, 300)), ''));
end $$;

-- only from the SQL Editor
create or replace function public.hsc_admin_set(p text) returns text language plpgsql security definer set search_path = '' as $$
begin
  if length(p) < 12 then raise exception 'Use at least 12 characters'; end if;
  insert into public.hsc_admin (one, hash) values (true, extensions.crypt(p, extensions.gen_salt('bf', 10))) on conflict (one) do update set hash = excluded.hash, fails = 0, until = null;
  delete from public.hsc_admin_session where true; insert into public.hsc_admin_log (action) values ('password set');
  return 'The admin password is set';
end $$;

-- five wrong passwords close the door for 15 minutes; a session already open is not affected. It lasts a week
create or replace function public.hsc_admin_in(p text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare a public.hsc_admin; t text;
begin
  select * into a from public.hsc_admin for update;
  if not found then return jsonb_build_object('ok', false, 'why', 'unset'); end if;
  if a.until > now() then return jsonb_build_object('ok', false, 'why', 'wait'); end if;
  if p is null or length(p) > 72 or extensions.crypt(p, a.hash) <> a.hash then
    update public.hsc_admin set fails = case when a.fails >= 4 then 0 else a.fails + 1 end, until = case when a.fails >= 4 then now() + interval '15 minutes' end where one;
    return jsonb_build_object('ok', false, 'why', 'wrong');
  end if;
  update public.hsc_admin set fails = 0, until = null where one;
  delete from public.hsc_admin_session where until < now();
  t := encode(extensions.gen_random_bytes(32), 'hex');
  insert into public.hsc_admin_session values (encode(extensions.digest(t, 'sha256'), 'hex'), now() + interval '7 days');
  insert into public.hsc_admin_log (action) values ('signed in');
  return jsonb_build_object('ok', true, 'token', t);
end $$;
create or replace function public.hsc_admin_is(t text) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.hsc_admin_session where token = encode(extensions.digest(coalesce(t, ''), 'sha256'), 'hex') and until > now()) $$;

create or replace function public.hsc_admin_do(t text, p_q text, p_sub text, p_action text, p_level int) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.hsc_admin_is(t) then raise exception 'signed out' using errcode = '42501'; end if;
  if p_action = 'taken down' then insert into public.hsc_fix (q, sub, down) values (p_q, p_sub, true) on conflict (q) do update set down = true, at = now();
  elsif p_action = 'put back' then delete from public.hsc_fix where q = p_q and level is null; update public.hsc_fix set down = false, at = now() where q = p_q;
  elsif p_action = 'level set' then
    if p_level is null then raise exception 'no level'; end if;
    insert into public.hsc_fix (q, sub, level) values (p_q, p_sub, p_level) on conflict (q) do update set level = p_level, at = now();
  elsif p_action = 'signed out' then delete from public.hsc_admin_session where token = encode(extensions.digest(t, 'sha256'), 'hex');
  elsif p_action <> 'reports closed' then raise exception 'unknown action'; end if;
  if p_action <> 'signed out' then delete from public.hsc_report where q = p_q and (p_action <> 'level set' or kind = 'level'); end if;
  insert into public.hsc_admin_log (q, sub, action, level) values (coalesce(p_q, ''), coalesce(p_sub, ''), p_action, case when p_action = 'level set' then p_level end);
end $$;
create or replace function public.hsc_admin_list(t text) returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.hsc_admin_is(t) then raise exception 'signed out' using errcode = '42501'; end if;
  return jsonb_build_object(
    'open', (select coalesce(jsonb_agg(x order by x.last desc), '[]'::jsonb) from (select q, min(sub) as sub, count(*) filter (where kind = 'wrong') as wrong, jsonb_agg(level) filter (where kind = 'level') as levels, jsonb_agg(note) filter (where note is not null) as notes, max(at) as last from public.hsc_report group by q order by max(at) desc limit 200) x),
    'down', (select coalesce(jsonb_agg(jsonb_build_object('q', q, 'sub', sub) order by at desc), '[]'::jsonb) from public.hsc_fix where down));
end $$;
revoke execute on function public.hsc_report_add(text, text, text, int, text), public.hsc_admin_set(text), public.hsc_admin_in(text), public.hsc_admin_is(text), public.hsc_admin_do(text, text, text, text, int), public.hsc_admin_list(text) from public, anon, authenticated;
grant execute on function public.hsc_report_add(text, text, text, int, text), public.hsc_admin_in(text), public.hsc_admin_do(text, text, text, text, int), public.hsc_admin_list(text) to anon, authenticated;
notify pgrst, 'reload schema';
