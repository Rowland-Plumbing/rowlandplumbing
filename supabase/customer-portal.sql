-- RP Management: the Customer Portal (Dec 2026).
-- Paste into Supabase, SQL Editor, New query, then Run. Safe to run more than once.
--
-- What it does
--   A customer opens a private link (app.rowlandplumbing.com/portal/#<long random key>) and sees one job:
--   its status, task checklist, estimate, invoice, ways to pay and reports. They can look and pay. They can change nothing.
--
-- How it is locked down
--   * The page never reads a table. It can only call the three functions below, and each one needs the key.
--   * A key is 43 random characters made on the staff phone. A wrong, turned-off or expired key gets the same "not found".
--   * Wrong keys are counted. Eight from one place in ten minutes, or 300 in an hour from anywhere, and the door shuts for a while.
--   * The functions return only the customer-safe copy the app saved for that job (portal/<job id>). That copy has no address,
--     phone, email, notes, costs or crew details, so those can't leak from here even by mistake.
--   * A link closes by itself 24 hours after the job is completed AND every invoice on it is paid, or 90 days after
--     completion if an invoice is never paid. The owner can turn off one link, or every link at once (Settings).
--
-- Where things live (all inside the existing docs table, so the app's sign-in rules already cover them)
--   portal/<job id>    the customer-safe copy and the key. Written by the app. Team members only.
--   portalx/<job id>   what the page reports back: times opened, update choice, "I sent my payment". Written only here.

create index if not exists docs_portal_key_idx on public.docs ((data->>'k')) where col = 'portal';

-- Wrong-key attempts, kept for a day. Nobody can read or write this table directly.
create table if not exists public.portal_fails (
  id  bigint generated always as identity primary key,
  ip  text not null default '',
  at  timestamptz not null default now()
);
create index if not exists portal_fails_at_idx on public.portal_fails (at);
alter table public.portal_fails enable row level security;
revoke all on public.portal_fails from anon, authenticated;

-- Who is asking, as best the network tells us. Used only to slow down guessing.
create or replace function public.portal_ip() returns text
language plpgsql stable security definer set search_path = public as $$
declare h json;
begin
  begin h := current_setting('request.headers', true)::json; exception when others then h := null; end;
  return left(btrim(split_part(coalesce(h->>'cf-connecting-ip', h->>'x-forwarded-for', ''), ',', 1)), 60);
end $$;

-- Turns a key into its job id. Returns '' for anything that should not open, and a reason in p_why:
--   none (wrong, missing or turned off), slow (too many wrong tries), off (owner turned the customer page off), closed (expired).
create or replace function public.portal_open(p_key text, out job_id text, out why text)
language plpgsql security definer set search_path = public as $$
declare
  v_ip   text := public.portal_ip();
  v_page jsonb; v_job jsonb; v_x jsonb; v_set jsonb;
  v_done boolean; v_paid boolean; v_close timestamptz; v_bills int; v_open int;
begin
  job_id := ''; why := 'none';
  if p_key is null or length(p_key) < 40 or length(p_key) > 64 or p_key !~ '^[A-Za-z0-9_-]+$' then return; end if;

  delete from portal_fails where at < now() - interval '1 day';
  if (select count(*) from portal_fails f where f.ip = v_ip and f.at > now() - interval '10 minutes') >= 8
     or (select count(*) from portal_fails f where f.at > now() - interval '1 hour') >= 300 then
    why := 'slow'; return;
  end if;

  select d.data into v_page from docs d where d.col = 'portal' and d.data->>'k' = p_key limit 1;
  if v_page is null then insert into portal_fails (ip) values (v_ip); return; end if;
  if coalesce(v_page->>'off', '') = 'true' then return; end if;

  select d.data into v_set from docs d where d.path = 'meta/settings';
  if coalesce(v_set->>'portalOff', '') = 'true' then why := 'off'; return; end if;

  select d.data into v_job from docs d where d.path = 'jobs/' || (v_page->>'id');
  if v_job is null or v_job->>'status' = 'cancelled' then return; end if;

  -- Closing time: 24 hours after the job is completed and every invoice is paid. Reopened or unpaid again clears it.
  select count(*) filter (where d.data->>'status' not in ('quote', 'void')),
         count(*) filter (where d.data->>'status' not in ('quote', 'void', 'paid'))
    into v_bills, v_open from docs d where d.col = 'invoices' and d.data->>'jobId' = v_page->>'id';
  v_done := v_job->>'status' = 'done';
  v_paid := v_bills > 0 and v_open = 0;
  select d.data into v_x from docs d where d.path = 'portalx/' || (v_page->>'id');
  v_x := coalesce(v_x, '{}'::jsonb);
  begin v_close := (v_x->>'closeAt')::timestamptz; exception when others then v_close := null; end;
  if v_done and v_paid then
    if v_close is null then
      v_close := now() + interval '24 hours';
      perform public.portal_note(v_page->>'id', jsonb_build_object('closeAt', v_close));
    elsif v_close < now() then why := 'closed'; return;
    end if;
  elsif v_close is not null then
    perform public.portal_note(v_page->>'id', jsonb_build_object('closeAt', null));
  end if;
  -- Backstop for invoices that are never paid: 90 days after the job was completed.
  if v_done and coalesce(v_job->>'doneOn', '') ~ '^\d{4}-\d{2}-\d{2}$' and (v_job->>'doneOn')::date < (now() - interval '90 days')::date then
    why := 'closed'; return;
  end if;

  job_id := v_page->>'id'; why := '';
end $$;

-- Saves a few fields on portalx/<job id>, leaving the rest as they are.
create or replace function public.portal_note(p_job text, p jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform set_config('rp.portal_note', '1', true);   -- tells the guard below this write comes from here (lasts for this request only)
  insert into docs (path, col, data) values ('portalx/' || p_job, 'portalx', jsonb_build_object('id', p_job) || p)
  on conflict (path) do update set data = docs.data || excluded.data, updated_at = now();
end $$;

-- Forget "I sent my payment" for a job.
create or replace function public.portal_unsay(p_job text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform set_config('rp.portal_note', '1', true);
  update docs set data = data - 'said', updated_at = now() where path = 'portalx/' || p_job and data ? 'said';
end $$;

-- 1. The page itself: everything the customer sees, plus live paid or unpaid for each invoice.
create or replace function public.customer_page(p_key text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  o record; v_page jsonb; v_x jsonb; v_inv jsonb; v_last timestamptz;
begin
  select * into o from public.portal_open(p_key);
  if o.job_id = '' then return jsonb_build_object('err', o.why); end if;

  select d.data - 'k' into v_page from docs d where d.path = 'portal/' || o.job_id;
  select coalesce(jsonb_agg(jsonb_build_object('id', d.data->>'id', 'status', d.data->>'status', 'bal', d.data->'bal')), '[]'::jsonb)
    into v_inv from docs d where d.col = 'invoices' and d.data->>'jobId' = o.job_id and d.data->>'status' <> 'void';

  -- Count an opening at most once every 15 minutes, so a page left open doesn't run the number up.
  select d.data into v_x from docs d where d.path = 'portalx/' || o.job_id;
  v_x := coalesce(v_x, '{}'::jsonb);
  -- "I sent my payment" clears itself once the team has recorded a payment since.
  if v_x ? 'said' and (select coalesce(sum((d.data->>'bal')::numeric), 0) from docs d
      where d.col = 'invoices' and d.data->>'jobId' = o.job_id and d.data->>'status' not in ('quote', 'void')) < coalesce((v_x->'said'->>'bal')::numeric, 0) - 0.004 then
    perform public.portal_unsay(o.job_id); v_x := v_x - 'said';
  end if;
  begin v_last := (v_x->>'seen')::timestamptz; exception when others then v_last := null; end;
  if v_last is null or v_last < now() - interval '15 minutes' then
    perform public.portal_note(o.job_id, jsonb_build_object('seen', now(), 'views', coalesce((v_x->>'views')::int, 0) + 1,
      'first', coalesce(v_x->'first', to_jsonb(now()))));
  end if;

  return jsonb_build_object('ok', true, 'page', v_page, 'inv', v_inv, 'now', now(),
    'x', jsonb_build_object('notify', coalesce(v_x->>'notify', ''), 'said', v_x->'said', 'closeAt', v_x->'closeAt'));
end $$;

-- 2. The two things a customer can tell us: whether they want update texts, and "I sent my payment".
--    Neither changes a job or an invoice. A payment is only ever recorded by the team, or by Square for cards.
create or replace function public.customer_say(p_key text, p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  o record; v_x jsonb; v_page jsonb; v_how text; v_amt numeric; v_bal numeric; v_at timestamptz; v_name text; v_now text;
begin
  select * into o from public.portal_open(p_key);
  if o.job_id = '' then return jsonb_build_object('err', o.why); end if;

  if p ? 'notify' then
    if p->>'notify' not in ('yes', 'no') then return jsonb_build_object('err', 'bad'); end if;
    perform public.portal_note(o.job_id, jsonb_build_object('notify', p->>'notify', 'notifyAt', now()));
    return jsonb_build_object('ok', true);
  end if;

  if p ? 'said' then
    v_how := p->'said'->>'how';
    begin v_amt := round((p->'said'->>'amount')::numeric, 2); exception when others then v_amt := null; end;
    if v_how is null or v_how not in ('Zelle', 'Venmo', 'Cash App', 'Check') or v_amt is null or v_amt <= 0 or v_amt > 250000 then
      return jsonb_build_object('err', 'bad');
    end if;
    select d.data into v_x from docs d where d.path = 'portalx/' || o.job_id;
    begin v_at := (v_x->'said'->>'at')::timestamptz; exception when others then v_at := null; end;
    if v_at is not null and v_at > now() - interval '2 minutes' then return jsonb_build_object('ok', true); end if;   -- a double tap
    select coalesce(sum((d.data->>'bal')::numeric), 0) into v_bal from docs d
      where d.col = 'invoices' and d.data->>'jobId' = o.job_id and d.data->>'status' not in ('quote', 'void');
    if v_bal <= 0 then return jsonb_build_object('err', 'bad'); end if;
    v_amt := least(v_amt, v_bal);
    perform public.portal_note(o.job_id, jsonb_build_object('said', jsonb_build_object('how', v_how, 'amount', v_amt, 'at', now(), 'bal', v_bal)));

    -- A task for the owner, with a phone alert on the next minute: check that the money arrived, then record it.
    select d.data into v_page from docs d where d.path = 'portal/' || o.job_id;
    v_name := coalesce(nullif(v_page->>'name', ''), 'A customer');
    v_now := to_char(now() at time zone 'America/New_York', 'YYYY-MM-DD"T"HH24:MI');
    insert into docs (path, col, data) values ('todos/portalpay-' || o.job_id, 'todos', jsonb_build_object(
      'id', 'portalpay-' || o.job_id, 'ts', (extract(epoch from now()) * 1000)::bigint, 'by', 'owner', 'byName', 'Customer Portal',
      'who', 'owner', 'whoName', 'Owner', 'done', false, 'kind', 'task', 'jobId', o.job_id,
      'title', v_name || ' says they sent $' || to_char(v_amt, 'FM999,999,990.00') || ' by ' || v_how,
      'due', left(v_now, 10), 'remind', v_now, 'remindAt', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'), 'place', '', 'cart', false,
      'note', 'Sent from their Customer Portal. Check that the money arrived, then open the job and record the payment on the invoice. Their page shows Payment pending until you do.'))
    on conflict (path) do update set data = excluded.data, updated_at = now();
    return jsonb_build_object('ok', true);
  end if;

  return jsonb_build_object('err', 'bad');
end $$;

-- 3. Report photos, only once the team has shared a report for the job. After photos only, never receipts.
create or replace function public.customer_photos(p_key text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare o record; v_page jsonb; v_out jsonb;
begin
  select * into o from public.portal_open(p_key);
  if o.job_id = '' then return jsonb_build_object('err', o.why); end if;
  select d.data into v_page from docs d where d.path = 'portal/' || o.job_id;
  if coalesce(v_page->>'photos', '') <> 'true' then return jsonb_build_object('ok', true, 'photos', '[]'::jsonb); end if;
  select coalesce(jsonb_agg(x.p order by x.ts), '[]'::jsonb) into v_out from (
    select jsonb_build_object('data', d.data->>'data', 'w', d.data->'w', 'h', d.data->'h') as p, coalesce((d.data->>'ts')::numeric, 0) as ts
    from docs d where d.col = 'jobs/' || o.job_id || '/photos' and d.data->>'kind' = 'after'
      and d.data->>'data' ~ '^data:image/(jpeg|png);base64,'
    order by 2 limit 12) x;
  return jsonb_build_object('ok', true, 'photos', v_out);
end $$;

-- For the team: how many wrong keys were tried lately. The app warns the owner when this jumps.
create or replace function public.portal_health() returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_member() then raise exception 'Team members only' using errcode = '42501'; end if;
  return jsonb_build_object(
    'hour', (select count(*) from portal_fails where at > now() - interval '1 hour'),
    'day',  (select count(*) from portal_fails where at > now() - interval '1 day'));
end $$;

-- For the team: clear "I sent my payment" when the money didn't arrive.
create or replace function public.portal_said_clear(p_job text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_member() then raise exception 'Team members only' using errcode = '42501'; end if;
  perform public.portal_unsay(p_job);
end $$;

-- Only the three customer functions are open to the page. The helpers can't be called from outside at all.
revoke all on function public.portal_ip(), public.portal_open(text), public.portal_note(text, jsonb), public.portal_unsay(text),
  public.customer_page(text), public.customer_say(text, jsonb), public.customer_photos(text), public.portal_health(), public.portal_said_clear(text) from public, anon, authenticated;
grant execute on function public.customer_page(text), public.customer_say(text, jsonb), public.customer_photos(text) to anon, authenticated;
grant execute on function public.portal_health(), public.portal_said_clear(text) to authenticated;

-- The page's reports (portalx) are written only by the functions above. Team members can read them, and can delete one
-- when a link is turned off or replaced. Nobody can add or edit one directly, so "times opened" and "I sent my payment" can't be faked.
create or replace function public.guard_portalx() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if coalesce(current_setting('rp.portal_note', true), '') = '1' then return new; end if;
  raise exception 'The customer page keeps this record itself' using errcode = '42501';
end $$;
drop trigger if exists guard_portalx on public.docs;
create trigger guard_portalx before insert or update on public.docs
  for each row when (new.col = 'portalx') execute function public.guard_portalx();
revoke all on function public.guard_portalx() from public, anon, authenticated;
