-- RP Manager: only the Owner and Admins can delete jobs, customers, services and customer pages.
-- Paste into Supabase, SQL Editor, New query, then Run. Safe to run more than once.
-- The app already hides these Delete buttons from Crew. This makes the database refuse too, so a Crew login
-- can't remove them any other way. Crew can still delete what they manage: stock items, cart lines, tasks and job photos.
-- roles.sql now includes this rule, so running roles.sql does the same thing and this file isn't needed.
-- If you do run it, run roles.sql first: the rule below uses the Clerk check that roles.sql creates.

drop policy if exists docs_delete on public.docs;
create policy docs_delete on public.docs for delete to authenticated using (
  public.is_member() and not public.clerk_locked(col) and (
    public.is_owner()
    or (public.is_staff() and (col in ('books', 'invoices', 'jobs', 'customers', 'flat', 'portal', 'portalx') or col like 'bookpics/%'))
    or (col not in ('meta', 'punches', 'books', 'profiles', 'invoices', 'jobs', 'customers', 'flat', 'portal', 'portalx') and col not like 'bookpics/%')
  ));
