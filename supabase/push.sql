-- RP Management: phone notifications.
-- Paste into Supabase, SQL Editor, New query, then Run. Safe to run more than once.
-- Before running: replace PASTE_CRON_SECRET_HERE (two places below) with the same CRON_SECRET you saved in Edge Function secrets.

-- 1. Where each phone's notification address is kept. Each person can only see and change their own.
create table if not exists public.push_subs (
  endpoint   text primary key,
  user_id    uuid not null references auth.users (id) on delete cascade,
  member_id  text not null,
  sub        jsonb not null,
  prefs      jsonb not null default '{}'::jsonb,
  ua         text not null default '',
  updated_at timestamptz not null default now()
);
alter table public.push_subs enable row level security;
drop policy if exists push_own on public.push_subs;
create policy push_own on public.push_subs for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and member_id = public.my_member_id());
grant select, insert, update, delete on public.push_subs to authenticated;
grant select, insert, update, delete on public.push_subs to service_role;

-- 2. The schedule: every minute for task reminders. The 7 AM Eastern morning summary goes out on the first run after 7:00.
--    (rp-notify-daily is harmless: the function ignores it unless forced.)
create extension if not exists pg_cron;
create extension if not exists pg_net;
select cron.unschedule(jobname) from cron.job where jobname in ('rp-notify-daily', 'rp-notify-tick');
select cron.schedule('rp-notify-daily', '0 12,13 * * *', $$
  select net.http_post(
    url := 'https://nocsbsddrpklglxpuqjc.supabase.co/functions/v1/notify',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', 'PASTE_CRON_SECRET_HERE'),
    body := '{"kind":"daily"}'::jsonb)
$$);
select cron.schedule('rp-notify-tick', '* * * * *', $$
  select net.http_post(
    url := 'https://nocsbsddrpklglxpuqjc.supabase.co/functions/v1/notify',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', 'PASTE_CRON_SECRET_HERE'),
    body := '{"kind":"tick"}'::jsonb)
$$);
