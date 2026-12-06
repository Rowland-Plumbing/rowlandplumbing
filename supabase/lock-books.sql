-- RP Management: keep tax records (expenses, mileage, paychecks) private to the owner.
-- Paste into Supabase, SQL Editor, New query, then Run. Safe to run more than once.

drop policy if exists docs_read on public.docs;
create policy docs_read on public.docs for select to authenticated using (
  public.is_member() and (
    public.is_owner()
    or (col = 'meta' and path = 'meta/settings')
    or (col = 'punches' and data->>'who' = public.my_member_id())
    or (col not in ('meta', 'punches', 'books') and col not like 'bookpics/%')
  ));
drop policy if exists docs_insert on public.docs;
create policy docs_insert on public.docs for insert to authenticated with check (
  public.is_member() and (
    public.is_owner()
    or (col = 'punches' and data->>'who' = public.my_member_id())
    or (col not in ('meta', 'punches', 'books') and col not like 'bookpics/%')
  ));
drop policy if exists docs_update on public.docs;
create policy docs_update on public.docs for update to authenticated using (
  public.is_member() and (
    public.is_owner()
    or (col = 'punches' and data->>'who' = public.my_member_id())
    or (col not in ('meta', 'punches', 'books') and col not like 'bookpics/%')
  )) with check (
  public.is_member() and (
    public.is_owner()
    or (col = 'punches' and data->>'who' = public.my_member_id())
    or (col not in ('meta', 'punches', 'books') and col not like 'bookpics/%')
  ));
drop policy if exists docs_delete on public.docs;
create policy docs_delete on public.docs for delete to authenticated using (
  public.is_member() and (public.is_owner() or col not in ('meta', 'punches', 'books') and col not like 'bookpics/%'));
