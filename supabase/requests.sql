-- RP Management: service requests from the website form.
-- Paste into Supabase, SQL Editor, New query, then Run. Safe to run more than once.
--
-- The public form can only call submit_request. It cannot read anything, and it can only add one
-- new unscheduled job marked as a New Request. Everything is checked and trimmed here, in the database.

create or replace function public.submit_request(p jsonb) returns text
language plpgsql security definer set search_path = public as $$
declare
  v_id    text := 'req' || replace(gen_random_uuid()::text, '-', '');
  v_name  text := left(btrim(coalesce(p->>'name', '')), 80);
  v_phone text := left(regexp_replace(coalesce(p->>'phone', ''), '[^0-9]', '', 'g'), 15);
  v_email text := left(lower(btrim(coalesce(p->>'email', ''))), 120);
  v_zip   text := left(regexp_replace(coalesce(p->>'zip', ''), '[^0-9]', '', 'g'), 5);
  v_desc  text := left(btrim(coalesce(p->>'desc', '')), 2000);
  v_want  text := coalesce(p->>'want', '');
  v_urg   boolean := coalesce(p->>'urgent', '') in ('true', 'yes', '1');
  v_title text;
  v_recent int;
begin
  if coalesce(p->>'website', '') <> '' then return 'ok'; end if;   -- hidden field only robots fill in
  if v_name = '' or length(v_phone) < 10 or length(v_zip) <> 5 or length(v_desc) < 3 then
    raise exception 'Please fill in your name, phone number, ZIP code and what you need.' using errcode = '22023';
  end if;
  if v_email <> '' and v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'Please check your email address.' using errcode = '22023';
  end if;
  if v_want !~ '^\d{4}-\d{2}-\d{2}$' then v_want := ''; end if;
  if length(v_phone) = 11 and left(v_phone, 1) = '1' then v_phone := substr(v_phone, 2); end if;
  if length(v_phone) = 10 then
    v_phone := '(' || substr(v_phone, 1, 3) || ') ' || substr(v_phone, 4, 3) || '-' || substr(v_phone, 7, 4);
  end if;

  -- Limits, so the form can't be used to flood the app.
  select count(*) into v_recent from docs where col = 'jobs' and data->>'source' = 'web' and updated_at > now() - interval '1 hour';
  if v_recent >= 25 then raise exception 'We are getting a lot of requests right now. Please call us instead.' using errcode = '54000'; end if;
  select count(*) into v_recent from docs where col = 'jobs' and data->>'source' = 'web' and data->>'phone' = v_phone and updated_at > now() - interval '1 day';
  if v_recent >= 3 then raise exception 'We already have your request. We will call you soon.' using errcode = '54000'; end if;

  v_title := left(regexp_replace(split_part(v_desc, E'\n', 1), '\s+', ' ', 'g'), 60);
  if length(split_part(v_desc, E'\n', 1)) > 60 then v_title := rtrim(v_title) || '…'; end if;

  insert into docs (path, col, data) values ('jobs/' || v_id, 'jobs', jsonb_build_object(
    'id', v_id, 'ts', (extract(epoch from now()) * 1000)::bigint,
    'title', v_title, 'customer', v_name, 'phone', v_phone, 'email', v_email, 'zip', v_zip, 'address', '',
    'desc', v_desc, 'want', v_want, 'urgent', v_urg,
    'status', 'request', 'start', '', 'end', '', 'source', 'web', 'unread', true, 'reqAt', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
    'tasks', '[]'::jsonb, 'mats', '[]'::jsonb, 'crew', '[]'::jsonb));
  return v_id;
end $$;

revoke all on function public.submit_request(jsonb) from public;
grant execute on function public.submit_request(jsonb) to anon, authenticated;
