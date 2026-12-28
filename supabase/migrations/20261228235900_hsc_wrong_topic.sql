-- HSC Question Bank · reports of a wrong topic or out of syllabus, and the admin's new topic for a question ('course|topic|subtopic') or its syllabus tag. After 20261228233000_hsc_reports.sql. Safe to run twice.
alter table public.hsc_report add column if not exists topic text check (length(topic) between 3 and 400);
alter table public.hsc_fix add column if not exists topic text check (length(topic) between 3 and 400);
alter table public.hsc_fix add column if not exists oos boolean;
alter table public.hsc_admin_log add column if not exists topic text;
alter table public.hsc_report drop constraint if exists hsc_report_kind_check, drop constraint if exists hsc_report_topic;
alter table public.hsc_report add constraint hsc_report_kind_check check (kind in ('wrong', 'level', 'topic', 'oos')), add constraint hsc_report_topic check ((kind = 'topic') = (topic is not null));
drop function if exists public.hsc_report_add(text, text, text, int, text);
drop function if exists public.hsc_admin_do(text, text, text, text, int);
create or replace function public.hsc_report_add(p_q text, p_sub text, p_kind text, p_level int, p_note text, p_topic text default null) returns void language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.hsc_report where at > now() - interval '1 hour') >= 200 then raise exception 'busy'; end if;
  if (select count(*) from public.hsc_report where q = p_q) >= 25 then return; end if; -- enough people have said so
  insert into public.hsc_report (q, sub, kind, level, topic, note) values (p_q, p_sub, p_kind, p_level, p_topic, nullif(btrim(left(p_note, 300)), ''));
end $$;
create or replace function public.hsc_admin_do(t text, p_q text, p_sub text, p_action text, p_level int, p_topic text default null) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.hsc_admin_is(t) then raise exception 'signed out' using errcode = '42501'; end if;
  if p_action = 'taken down' then insert into public.hsc_fix (q, sub, down) values (p_q, p_sub, true) on conflict (q) do update set down = true, at = now();
  elsif p_action = 'put back' then delete from public.hsc_fix where q = p_q and level is null and topic is null and oos is null; update public.hsc_fix set down = false, at = now() where q = p_q;
  elsif p_action = 'level set' then
    if p_level is null then raise exception 'no level'; end if;
    insert into public.hsc_fix (q, sub, level) values (p_q, p_sub, p_level) on conflict (q) do update set level = p_level, at = now();
  elsif p_action = 'topic set' then
    if p_topic is null then raise exception 'no topic'; end if;
    insert into public.hsc_fix (q, sub, topic) values (p_q, p_sub, p_topic) on conflict (q) do update set topic = p_topic, at = now();
  elsif p_action in ('out of syllabus', 'in syllabus') then insert into public.hsc_fix (q, sub, oos) values (p_q, p_sub, p_action = 'out of syllabus') on conflict (q) do update set oos = excluded.oos, at = now();
  elsif p_action = 'signed out' then delete from public.hsc_admin_session where token = encode(extensions.digest(t, 'sha256'), 'hex');
  elsif p_action <> 'reports closed' then raise exception 'unknown action'; end if;
  if p_action <> 'signed out' then delete from public.hsc_report where q = p_q and kind = any (case p_action when 'level set' then '{level}'::text[] when 'topic set' then '{topic}' when 'out of syllabus' then '{oos}' when 'in syllabus' then '{oos}' else '{wrong,level,topic,oos}' end); end if;
  insert into public.hsc_admin_log (q, sub, action, level, topic) values (coalesce(p_q, ''), coalesce(p_sub, ''), p_action, case when p_action = 'level set' then p_level end, case when p_action = 'topic set' then p_topic end);
end $$;
create or replace function public.hsc_admin_list(t text) returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.hsc_admin_is(t) then raise exception 'signed out' using errcode = '42501'; end if;
  return jsonb_build_object(
    'open', (select coalesce(jsonb_agg(x order by x.last desc), '[]'::jsonb) from (select q, min(sub) as sub, count(*) filter (where kind = 'wrong') as wrong, count(*) filter (where kind = 'oos') as oos, jsonb_agg(level) filter (where kind = 'level') as levels, jsonb_agg(topic) filter (where kind = 'topic') as topics, jsonb_agg(note) filter (where note is not null) as notes, max(at) as last from public.hsc_report group by q order by max(at) desc limit 200) x),
    'down', (select coalesce(jsonb_agg(jsonb_build_object('q', q, 'sub', sub) order by at desc), '[]'::jsonb) from public.hsc_fix where down));
end $$;
revoke execute on function public.hsc_report_add(text, text, text, int, text, text), public.hsc_admin_do(text, text, text, text, int, text) from public, anon, authenticated;
grant execute on function public.hsc_report_add(text, text, text, int, text, text), public.hsc_admin_do(text, text, text, text, int, text) to anon, authenticated;
notify pgrst, 'reload schema';
