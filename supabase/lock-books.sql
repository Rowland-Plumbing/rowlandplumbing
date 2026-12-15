-- RP Manager: this file is retired. Do not paste the old version of it into Supabase.
--
-- It used to keep the tax records (expenses, mileage, paychecks) private to the owner, back when there were
-- only two roles. roles.sql now sets every access rule, including this one, for Owner, Admin, Clerk and Crew.
-- The old version of this file would put the two-role rules back: Admins would lose the books and Crew would
-- be able to read invoices again. So the rules were taken out of it.
--
-- To set or repair the access rules, run supabase/roles.sql. Running this file changes nothing.
select 'lock-books.sql is retired. Run supabase/roles.sql instead.' as note;
