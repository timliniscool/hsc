-- HSC Question Bank · an admin must be signed in to an account as well as know the password, and each action is kept with the account's email. After 20261228235900_hsc_wrong_topic.sql. Safe to run twice.
-- hsc_admin_log can be read by anyone (it is copied to GitHub), so the emails are in a table of their own that nobody can read directly: only a signed-in admin sees them, through hsc_admin_list.
create table if not exists public.hsc_admin_who (id bigint primary key references public.hsc_admin_log (id) on delete cascade, email text not null);
revoke all on public.hsc_admin_who from public, anon, authenticated;
alter table public.hsc_admin_who enable row level security;

-- a session belongs to one account. Those opened before this have none, so they end here
alter table public.hsc_admin_session add column if not exists uid uuid references auth.users (id) on delete cascade;
delete from public.hsc_admin_session where uid is null;
create or replace function public.hsc_admin_is(t text) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.hsc_admin_session where token = encode(extensions.digest(coalesce(t, ''), 'sha256'), 'hex') and until > now() and uid = auth.uid()) $$;

-- whatever is written to the log from the site gets the email of the account that did it
create or replace function public.hsc_admin_sign() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.hsc_admin_who (id, email) select new.id, u.email from auth.users u where u.id = auth.uid() and u.email <> '';
  return null;
end $$;
drop trigger if exists hsc_admin_sign on public.hsc_admin_log;
create trigger hsc_admin_sign after insert on public.hsc_admin_log for each row execute function public.hsc_admin_sign();

create or replace function public.hsc_admin_in(p text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare a public.hsc_admin; t text;
begin
  if not exists (select 1 from auth.users where id = auth.uid() and email <> '' and email_confirmed_at is not null) then return jsonb_build_object('ok', false, 'why', 'account'); end if;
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
  insert into public.hsc_admin_session (token, until, uid) values (encode(extensions.digest(t, 'sha256'), 'hex'), now() + interval '7 days', auth.uid());
  insert into public.hsc_admin_log (action) values ('signed in');
  return jsonb_build_object('ok', true, 'token', t);
end $$;

create or replace function public.hsc_admin_list(t text) returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.hsc_admin_is(t) then raise exception 'signed out' using errcode = '42501'; end if;
  return jsonb_build_object(
    'open', (select coalesce(jsonb_agg(x order by x.last desc), '[]'::jsonb) from (select q, min(sub) as sub, count(*) filter (where kind = 'wrong') as wrong, count(*) filter (where kind = 'oos') as oos, jsonb_agg(level) filter (where kind = 'level') as levels, jsonb_agg(topic) filter (where kind = 'topic') as topics, jsonb_agg(note) filter (where note is not null) as notes, max(at) as last from public.hsc_report group by q order by max(at) desc limit 200) x),
    'down', (select coalesce(jsonb_agg(jsonb_build_object('q', q, 'sub', sub) order by at desc), '[]'::jsonb) from public.hsc_fix where down),
    'log', (select coalesce(jsonb_agg(x order by x.id desc), '[]'::jsonb) from (select l.id, l.at, l.q, l.sub, l.action, l.level, l.topic, w.email from public.hsc_admin_log l left join public.hsc_admin_who w on w.id = l.id order by l.id desc limit 50) x));
end $$;
revoke execute on function public.hsc_admin_sign() from public, anon, authenticated;
revoke execute on function public.hsc_admin_in(text), public.hsc_admin_do(text, text, text, text, int, text), public.hsc_admin_list(text) from public, anon;
grant execute on function public.hsc_admin_in(text), public.hsc_admin_do(text, text, text, text, int, text), public.hsc_admin_list(text) to authenticated;
notify pgrst, 'reload schema';
