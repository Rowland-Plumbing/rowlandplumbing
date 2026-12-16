-- RP Manager: Supabase setup
-- Paste this whole file into Supabase, SQL Editor, New query, then click Run. It is safe to run more than once.
--
-- What it creates:
--   members  : who can sign in. The first person to sign up becomes the owner. Everyone else joins by invite.
--   invites  : invite codes the owner creates in the app.
--   docs     : every job, invoice, customer, item, service, photo, setting and time card entry.
-- Security (row level security):
--   Only active members can read or write anything. A removed member is locked out immediately.
--   Only the owner can read or change settings, the team list, pay rates and other people's time cards.
--   Crew can read and add only their own time card entries, can't change a clock-in time, and can't delete entries.

create table if not exists public.members (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  member_id  text not null unique,
  name       text not null default '',
  email      text not null default '',
  is_owner   boolean not null default false,
  status     text not null default 'active' check (status in ('active', 'removed')),
  joined_at  timestamptz not null default now()
);

create table if not exists public.invites (
  code       text primary key,
  member_id  text not null unique,
  name       text not null default '',
  is_owner   boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.docs (
  path       text primary key,
  col        text not null,
  data       jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid()
);
create index if not exists docs_col_idx on public.docs (col);

-- Helpers used by the rules. security definer so they can read members without tripping its own rules.
create or replace function public.my_member_id() returns text
language sql stable security definer set search_path = public as $$
  select member_id from public.members where user_id = auth.uid() and status = 'active'
$$;
create or replace function public.is_member() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.members where user_id = auth.uid() and status = 'active')
$$;
create or replace function public.is_owner() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.members where user_id = auth.uid() and status = 'active' and is_owner)
$$;

alter table public.members enable row level security;
alter table public.invites enable row level security;
alter table public.docs    enable row level security;

drop policy if exists members_read on public.members;
create policy members_read on public.members for select to authenticated
  using (user_id = auth.uid() or public.is_owner());
drop policy if exists invites_owner on public.invites;
create policy invites_owner on public.invites for all to authenticated
  using (public.is_owner()) with check (public.is_owner());

-- docs: owner-only paths are meta/* (settings and team), books (expenses, mileage, paychecks) and bookpics/* (their receipt photos).
-- Time cards live in col 'punches'; crew see only their own.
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

-- Crew can clock out and take breaks, but can't move their clock-in time or change a finished shift.
create or replace function public.guard_punch() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.col = 'punches' and not public.is_owner() then
    if tg_op = 'INSERT' and abs(extract(epoch from ((new.data->>'in')::timestamptz - now()))) > 900 then
      raise exception 'Clock in uses the current time' using errcode = '42501';
    end if;
    if tg_op = 'UPDATE' and old.data->>'out' is null and new.data->>'out' is not null
       and abs(extract(epoch from ((new.data->>'out')::timestamptz - now()))) > 900 then
      raise exception 'Clock out uses the current time' using errcode = '42501';
    end if;
    if tg_op = 'UPDATE' and (old.data->>'in' is distinct from new.data->>'in'
        or (old.data->>'out' is not null and old.data->>'out' is distinct from new.data->>'out')) then
      raise exception 'Only the owner can change times on a time card' using errcode = '42501';
    end if;
    if (new.data->'breakMin') is distinct from (case when tg_op = 'UPDATE' then old.data->'breakMin' end)
       or (new.data->'edited') is distinct from (case when tg_op = 'UPDATE' then old.data->'edited' end) then
      raise exception 'Only the owner can edit time entries' using errcode = '42501';
    end if;
  end if;
  new.updated_at := now();
  new.updated_by := auth.uid();
  return new;
end $$;
drop trigger if exists docs_guard on public.docs;
create trigger docs_guard before insert or update on public.docs for each row execute function public.guard_punch();

-- First sign-up becomes the owner. Returns the caller's member row either way.
create or replace function public.claim_owner(p_name text) returns public.members
language plpgsql security definer set search_path = public as $$
declare r public.members;
begin
  select * into r from public.members where user_id = auth.uid();
  if found then return r; end if;
  if exists (select 1 from public.members where is_owner) then
    raise exception 'This business already has an owner. Ask them for an invite link.' using errcode = '42501';
  end if;
  insert into public.members (user_id, member_id, name, email, is_owner)
    values (auth.uid(), 'owner', coalesce(nullif(p_name, ''), 'Owner'), coalesce(auth.jwt()->>'email', ''), true)
    returning * into r;
  return r;
end $$;

-- A crew member joins with the code from their invite link.
create or replace function public.accept_invite(p_code text, p_name text) returns public.members
language plpgsql security definer set search_path = public as $$
declare i public.invites; r public.members;
begin
  select * into r from public.members where user_id = auth.uid();
  if found then return r; end if;
  select * into i from public.invites where code = p_code;
  if not found then
    raise exception 'That invite link was already used or was cancelled. Ask for a new one.' using errcode = '42501';
  end if;
  insert into public.members (user_id, member_id, name, email, is_owner)
    values (auth.uid(), i.member_id, coalesce(nullif(p_name, ''), i.name), coalesce(auth.jwt()->>'email', ''), i.is_owner)
    returning * into r;
  delete from public.invites where code = p_code;
  return r;
end $$;

-- Owner keeps sign-in access in step with the team list: invite, rename, make owner, remove, restore.
create or replace function public.owner_sync_member(p_member_id text, p_name text, p_is_owner boolean, p_status text, p_code text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_owner() then raise exception 'Only the owner can manage the team' using errcode = '42501'; end if;
  if p_member_id = 'owner' then return; end if;
  if exists (select 1 from public.members where member_id = p_member_id) then
    update public.members set name = p_name, is_owner = p_is_owner,
      status = case when p_status = 'removed' then 'removed' else 'active' end
      where member_id = p_member_id;
    delete from public.invites where member_id = p_member_id;
  elsif p_status = 'removed' then
    delete from public.invites where member_id = p_member_id;
  else
    insert into public.invites (code, member_id, name, is_owner) values (p_code, p_member_id, p_name, p_is_owner)
      on conflict (member_id) do update set code = excluded.code, name = excluded.name, is_owner = excluded.is_owner;
  end if;
end $$;

grant execute on function public.claim_owner(text), public.accept_invite(text, text),
  public.owner_sync_member(text, text, boolean, text, text), public.is_member(), public.is_owner(), public.my_member_id() to authenticated;

-- Live updates between phones.
alter table public.docs replica identity full;
do $$ begin
  alter publication supabase_realtime add table public.docs;
exception when duplicate_object then null; end $$;

-- The Square webhook runs as service_role (no signed-in person). Let it read and record payments on invoices.
grant usage on schema public to service_role;
grant select, insert, update, delete on public.docs, public.members, public.invites to service_role;

-- Signed-in team members need table access too (the rules above still limit what each person sees).
grant select, insert, update, delete on public.docs to authenticated;
grant select on public.members, public.invites to authenticated;

-- ===== Roles: Owner, Admin, Clerk, Crew (same as supabase/roles.sql) =====
-- RP Manager: four roles. Owner (one only), Admin (office and paperwork), Clerk (paperwork only), Crew.
-- This also includes everything in lock-books.sql and crew-delete-lock.sql, so those files don't need to be run.
--   Owner: everything.
--   Admin: sees everything (invoices, customers, tax books, everyone's time cards, the team list) and can keep the books,
--          but can't change settings, the team or anyone else's time entries.
--   Clerk: reads and keeps the books like an Admin, but can't add, change or delete services, stock or equipment.
--          Jobs stay open to a Clerk here, because invoices, payments and customer edits update jobs behind the scenes.
--          The app is what stops a Clerk from editing a job directly.
--   Everyone: their own Account details (col 'profiles'), which only they and the owner and admin can read.
--   Crew:  their own time card, jobs (with the customer's name, phone and address), services and inventory.
--          No invoices, books, tax IDs, pay rates or settings. Crew can't delete jobs, customers, services or customer pages.

alter table public.members add column if not exists is_admin boolean not null default false;
alter table public.invites add column if not exists is_admin boolean not null default false;

create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.members where user_id = auth.uid() and status = 'active' and (is_owner or is_admin))
$$;

-- Clerk comes from the team list the owner keeps (meta/team), the same place the app reads it, so the two can't disagree.
create or replace function public.is_clerk() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1
      from public.members m
      join public.docs d on d.path = 'meta/team'
      cross join lateral jsonb_array_elements(case when jsonb_typeof(d.data->'list') = 'array' then d.data->'list' else '[]'::jsonb end) e
     where m.user_id = auth.uid() and m.status = 'active' and not m.is_owner
       and e->>'id' = m.member_id and e->>'role' = 'Clerk')
$$;
-- What a Clerk can't add, change or delete: services (flat), stock (items, locs) and equipment.
create or replace function public.clerk_locked(p_col text) returns boolean
language sql stable security definer set search_path = public as $$
  select p_col in ('flat', 'items', 'locs', 'equip') and public.is_clerk()
$$;

drop policy if exists docs_read on public.docs;
create policy docs_read on public.docs for select to authenticated using (
  public.is_member() and (
    public.is_staff()
    or (col = 'meta' and path = 'meta/settings')
    or (col = 'punches' and data->>'who' = public.my_member_id())
    or (col = 'profiles' and path = ('profiles/' || public.my_member_id()))
    or (col not in ('meta', 'punches', 'books', 'profiles', 'invoices') and col not like 'bookpics/%')
  ));
drop policy if exists docs_insert on public.docs;
create policy docs_insert on public.docs for insert to authenticated with check (
  public.is_member() and not public.clerk_locked(col) and (
    public.is_owner()
    or (public.is_staff() and (col in ('books', 'invoices') or col like 'bookpics/%'))
    or (col = 'punches' and data->>'who' = public.my_member_id())
    or (col = 'profiles' and path = ('profiles/' || public.my_member_id()))
    or (col not in ('meta', 'punches', 'books', 'profiles', 'invoices') and col not like 'bookpics/%')
  ));
drop policy if exists docs_update on public.docs;
create policy docs_update on public.docs for update to authenticated using (
  public.is_member() and not public.clerk_locked(col) and (
    public.is_owner()
    or (public.is_staff() and (col in ('books', 'invoices') or col like 'bookpics/%'))
    or (col = 'punches' and data->>'who' = public.my_member_id())
    or (col = 'profiles' and path = ('profiles/' || public.my_member_id()))
    or (col not in ('meta', 'punches', 'books', 'profiles', 'invoices') and col not like 'bookpics/%')
  )) with check (
  public.is_member() and not public.clerk_locked(col) and (
    public.is_owner()
    or (public.is_staff() and (col in ('books', 'invoices') or col like 'bookpics/%'))
    or (col = 'punches' and data->>'who' = public.my_member_id())
    or (col = 'profiles' and path = ('profiles/' || public.my_member_id()))
    or (col not in ('meta', 'punches', 'books', 'profiles', 'invoices') and col not like 'bookpics/%')
  ));
drop policy if exists docs_delete on public.docs;
create policy docs_delete on public.docs for delete to authenticated using (
  public.is_member() and not public.clerk_locked(col) and (
    public.is_owner()
    or (public.is_staff() and (col in ('books', 'invoices', 'jobs', 'customers', 'flat', 'portal', 'portalx') or col like 'bookpics/%'))
    or (col not in ('meta', 'punches', 'books', 'profiles', 'invoices', 'jobs', 'customers', 'flat', 'portal', 'portalx') and col not like 'bookpics/%')
  ));

-- A team member joins with the code from their invite link. Nobody joins as owner.
create or replace function public.accept_invite(p_code text, p_name text) returns public.members
language plpgsql security definer set search_path = public as $$
declare i public.invites; r public.members;
begin
  select * into r from public.members where user_id = auth.uid();
  if found then return r; end if;
  select * into i from public.invites where code = p_code;
  if not found then
    raise exception 'That invite link was already used or was cancelled. Ask for a new one.' using errcode = '42501';
  end if;
  insert into public.members (user_id, member_id, name, email, is_owner, is_admin)
    values (auth.uid(), i.member_id, coalesce(nullif(p_name, ''), i.name), coalesce(auth.jwt()->>'email', ''), false, i.is_admin)
    returning * into r;
  delete from public.invites where code = p_code;
  return r;
end $$;

-- Owner keeps sign-in access in step with the team list. There is only ever one owner.
drop function if exists public.owner_sync_member(text, text, boolean, text, text);
create or replace function public.owner_sync_member(p_member_id text, p_name text, p_is_owner boolean, p_status text, p_code text, p_is_admin boolean default false)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_owner() then raise exception 'Only the owner can manage the team' using errcode = '42501'; end if;
  if p_member_id = 'owner' then return; end if;
  if exists (select 1 from public.members where member_id = p_member_id) then
    update public.members set name = p_name, is_owner = false, is_admin = coalesce(p_is_admin, false),
      status = case when p_status = 'removed' then 'removed' else 'active' end
      where member_id = p_member_id;
    delete from public.invites where member_id = p_member_id;
  elsif p_status = 'removed' then
    delete from public.invites where member_id = p_member_id;
  else
    insert into public.invites (code, member_id, name, is_owner, is_admin) values (p_code, p_member_id, p_name, false, coalesce(p_is_admin, false))
      on conflict (member_id) do update set code = excluded.code, name = excluded.name, is_owner = false, is_admin = excluded.is_admin;
  end if;
end $$;

grant execute on function public.is_staff(), public.is_clerk(), public.clerk_locked(text), public.accept_invite(text, text),
  public.owner_sync_member(text, text, boolean, text, text, boolean) to authenticated;
