-- RP Management: online PDF copies for One-Tap Email and Text (Dec 2026). Up to 15 MB each; the app deletes copies after a day.
-- Sending an invoice by email saves its PDF here and puts a link in the message, so Mail opens with To and Subject filled in.
-- Each PDF sits under a long random name, so only someone with the link can open it. Only the owner and office can save them.
-- Paste into Supabase, SQL Editor, New query, then Run. Safe to run more than once.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('invoices', 'invoices', true, 15728640, array['application/pdf'])
on conflict (id) do update set public = true, file_size_limit = 15728640, allowed_mime_types = array['application/pdf'];

drop policy if exists invoices_staff_read on storage.objects;
drop policy if exists invoices_staff_add on storage.objects;
drop policy if exists invoices_staff_change on storage.objects;
drop policy if exists invoices_staff_delete on storage.objects;

create policy invoices_staff_read on storage.objects for select to authenticated using (bucket_id = 'invoices' and public.is_staff());
create policy invoices_staff_add on storage.objects for insert to authenticated with check (bucket_id = 'invoices' and public.is_staff());
create policy invoices_staff_change on storage.objects for update to authenticated using (bucket_id = 'invoices' and public.is_staff()) with check (bucket_id = 'invoices' and public.is_staff());
create policy invoices_staff_delete on storage.objects for delete to authenticated using (bucket_id = 'invoices' and public.is_staff());
