-- RP Management: turn off the old website request form (Dec 2026).
-- Requests now come from the "Get a Free Quote" form on rowlandplumbing.com, through the wix-quote function.
-- This stops anyone on the internet from calling submit_request. Requests already in the app stay as they are.
-- Paste into Supabase, SQL Editor, New query, then Run. Safe to run more than once.
revoke execute on function public.submit_request(jsonb) from anon, authenticated, public;
