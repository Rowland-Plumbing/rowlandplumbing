-- RP Management: let One-Tap Email and Text send PDFs up to 15 MB (completion reports with many photos).
-- Paste into Supabase, SQL Editor, New query, then Run. Safe to run more than once.
update storage.buckets set file_size_limit = 15728640 where id = 'invoices';
