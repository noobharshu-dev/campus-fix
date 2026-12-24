-- =====================================================================
-- Campus Issue Tracker: Supabase schema (v1, matches TRD v2)
-- Run this whole file once in Supabase Dashboard > SQL Editor.
-- Business rules live in the functions below, not in the frontend.
-- Clients cannot write to the main tables directly; they call functions.
-- =====================================================================

-- ---------- 1. Types ----------
create type public.user_role as enum ('student', 'hod', 'admin');
create type public.issue_status as enum
  ('reported', 'in_progress', 'done', 'resolved', 'reopened', 'auto_closed');
create type public.photo_kind as enum ('report', 'done', 'confirm', 'reopen');
create type public.photo_source as enum ('camera', 'upload');

-- ---------- 2. Tables ----------
create table public.allowed_email_domains (
  domain text primary key
);
insert into public.allowed_email_domains (domain) values ('rcciit.edu.in');

-- Emails of banned users. A banned person cannot sign up again with the same email.
create table public.blocked_emails (
  email text primary key
);

create table public.departments (
  id   uuid primary key default gen_random_uuid(),
  name text not null unique
);

create table public.categories (
  id   uuid primary key default gen_random_uuid(),
  name text not null unique
);

-- Each place belongs to exactly one responsible department.
-- Shared areas (corridor, canteen, library) point to a default owner.
create table public.locations (
  id            uuid primary key default gen_random_uuid(),
  block         text not null,
  floor         text not null,
  room          text not null,
  department_id uuid not null references public.departments (id),
  unique (block, floor, room)
);

create table public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  role          public.user_role not null default 'student',
  display_name  text,
  department_id uuid references public.departments (id),  -- set for HODs
  banned        boolean not null default false,
  created_at    timestamptz not null default now()
);

create table public.issues (
  id              uuid primary key default gen_random_uuid(),
  reporter_id     uuid references public.profiles (id) on delete set null,  -- null after the reporter deletes their account
  category_id     uuid not null references public.categories (id),
  location_id     uuid not null references public.locations (id),
  department_id   uuid not null references public.departments (id),
  description     text check (description is null or length(description) <= 1000),
  status          public.issue_status not null default 'reported',
  handled_by      text check (handled_by is null or length(handled_by) <= 100),
  created_at      timestamptz not null default now(),
  in_progress_at  timestamptz,
  done_at         timestamptz,
  auto_close_at   timestamptz,
  closed_at       timestamptz,
  reopen_count    int not null default 0,
  admin_review    boolean not null default false,  -- set on a second reopen
  hidden          boolean not null default false   -- moderation: hidden from the public board
);
create index issues_status_idx     on public.issues (status);
create index issues_department_idx on public.issues (department_id);
create index issues_reporter_idx   on public.issues (reporter_id);
create index issues_place_idx      on public.issues (location_id, category_id);

-- created_at always comes from the database clock, never from the client.
create table public.issue_photos (
  id           uuid primary key default gen_random_uuid(),
  issue_id     uuid not null references public.issues (id) on delete cascade,
  kind         public.photo_kind not null,
  source       public.photo_source not null default 'camera',
  storage_path text not null,
  uploaded_by  uuid references public.profiles (id) on delete set null,
  created_at   timestamptz not null default now()
);
create index issue_photos_issue_idx on public.issue_photos (issue_id);

create table public.issue_events (
  id         uuid primary key default gen_random_uuid(),
  issue_id   uuid not null references public.issues (id) on delete cascade,
  actor_id   uuid references public.profiles (id) on delete set null,
  event      text not null,
  note       text check (note is null or length(note) <= 500),
  created_at timestamptz not null default now()
);
create index issue_events_issue_idx on public.issue_events (issue_id);

-- "Me too" is a priority signal only. It never affects fix or reopen checks.
create table public.me_too (
  issue_id   uuid not null references public.issues (id) on delete cascade,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (issue_id, user_id)
);

create table public.notifications (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles (id) on delete cascade,
  issue_id   uuid references public.issues (id) on delete cascade,
  message    text not null,
  read       boolean not null default false,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, read);

-- ---------- 3. Auth hooks ----------
-- Only allow sign-ups from allowed domains (rcciit.edu.in by default).
-- For demo HOD accounts, add a domain: insert into allowed_email_domains values ('demo.local');
create function public.enforce_email_domain() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from public.blocked_emails where email = lower(new.email)) then
    raise exception 'This email address cannot be used';
  end if;
  if not exists (
    select 1 from public.allowed_email_domains
    where domain = lower(split_part(new.email, '@', 2))
  ) then
    raise exception 'Only college email addresses are allowed';
  end if;
  return new;
end $$;

create trigger enforce_email_domain
  before insert on auth.users
  for each row execute function public.enforce_email_domain();

-- Every new user gets a profile with role 'student'.
-- Promote HODs and admins manually (see the seed section at the bottom).
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, split_part(new.email, '@', 1));
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- 4. Helper functions ----------
create function public.app_role() returns public.user_role
language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid()
$$;

create function public.app_department() returns uuid
language sql stable security definer set search_path = public as $$
  select department_id from public.profiles where id = auth.uid()
$$;

-- Every write by a student starts here: must be logged in and not banned.
create function public.assert_active() returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Login required'; end if;
  if exists (select 1 from public.profiles where id = auth.uid() and banned) then
    raise exception 'Your account is suspended';
  end if;
end $$;

-- True if the caller is an admin, or the HOD of the issue's department.
create function public.can_manage_issue(p_issue_id uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.issues i
    where i.id = p_issue_id
      and (public.app_role() = 'admin'
           or (public.app_role() = 'hod' and i.department_id = public.app_department()))
  )
$$;

-- Photos must live in the caller's own storage folder: <user id>/<file>.jpg
create function public.photo_path_ok(p_path text) returns boolean
language sql stable set search_path = public as $$
  select p_path is not null
     and split_part(p_path, '/', 1) = auth.uid()::text
     and length(p_path) <= 300
$$;

-- ---------- 5. Business functions (the only way to change issues) ----------

-- Student files a report. One call = issue + report photo + event.
create function public.submit_issue(
  p_category_id  uuid,
  p_location_id  uuid,
  p_description  text,
  p_photo_path   text,
  p_photo_source public.photo_source default 'camera'
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_dept  uuid;
  v_issue uuid;
  v_count int;
begin
  perform public.assert_active();
  if not public.photo_path_ok(p_photo_path) then raise exception 'Invalid photo path'; end if;

  select count(*) into v_count from public.issues
   where reporter_id = auth.uid() and created_at > now() - interval '1 day';
  if v_count >= 10 then raise exception 'Daily report limit reached'; end if;

  -- Stops double taps and accidental repeats: same place and category, still open, last 24 h.
  if exists (select 1 from public.issues
              where reporter_id = auth.uid() and location_id = p_location_id
                and category_id = p_category_id
                and status in ('reported', 'in_progress', 'reopened')
                and created_at > now() - interval '1 day') then
    raise exception 'You already reported this. Check your reports before filing again';
  end if;

  select department_id into v_dept from public.locations where id = p_location_id;
  if v_dept is null then raise exception 'Unknown location'; end if;

  insert into public.issues (reporter_id, category_id, location_id, department_id, description)
  values (auth.uid(), p_category_id, p_location_id, v_dept, nullif(trim(p_description), ''))
  returning id into v_issue;

  insert into public.issue_photos (issue_id, kind, source, storage_path, uploaded_by)
  values (v_issue, 'report', p_photo_source, p_photo_path, auth.uid());

  insert into public.issue_events (issue_id, actor_id, event)
  values (v_issue, auth.uid(), 'reported');

  return v_issue;
end $$;

-- A student backs up an existing issue instead of filing a duplicate.
create function public.add_me_too(p_issue_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v_reporter uuid; v_status public.issue_status;
begin
  perform public.assert_active();
  select reporter_id, status into v_reporter, v_status from public.issues where id = p_issue_id;
  if v_status is null then raise exception 'Issue not found'; end if;
  if v_status not in ('reported', 'in_progress', 'reopened') then
    raise exception 'This issue is no longer open';
  end if;
  if v_reporter = auth.uid() then return; end if;  -- reporter already counts once
  if (select count(*) from public.me_too
       where user_id = auth.uid() and created_at > now() - interval '1 day') >= 30 then
    raise exception 'Daily Me too limit reached';
  end if;
  insert into public.me_too (issue_id, user_id) values (p_issue_id, auth.uid())
  on conflict do nothing;
end $$;

-- HOD (or admin) starts work.
create function public.mark_in_progress(p_issue_id uuid, p_handled_by text default null)
returns void language plpgsql security definer set search_path = public as $$
declare v_reporter uuid;
begin
  if not public.can_manage_issue(p_issue_id) then raise exception 'Not allowed'; end if;

  update public.issues
     set status = 'in_progress', in_progress_at = now(),
         handled_by = coalesce(nullif(trim(p_handled_by), ''), handled_by)
   where id = p_issue_id and status in ('reported', 'reopened')
   returning reporter_id into v_reporter;
  if not found then raise exception 'Issue is not waiting for work'; end if;

  insert into public.issue_events (issue_id, actor_id, event) values (p_issue_id, auth.uid(), 'in_progress');
  if v_reporter is not null then  -- null when the reporter deleted their account
    insert into public.notifications (user_id, issue_id, message)
    values (v_reporter, p_issue_id, 'Your issue is now in progress.');
  end if;
end $$;

-- HOD (or admin) taps Done. Photo is optional. Starts the 3-day confirmation window.
create function public.mark_done(
  p_issue_id   uuid,
  p_photo_path text default null,
  p_handled_by text default null
) returns void language plpgsql security definer set search_path = public as $$
declare v_reporter uuid;
begin
  if not public.can_manage_issue(p_issue_id) then raise exception 'Not allowed'; end if;
  if p_photo_path is not null and not public.photo_path_ok(p_photo_path) then
    raise exception 'Invalid photo path';
  end if;

  update public.issues
     set status = 'done', done_at = now(), auto_close_at = now() + interval '3 days',
         handled_by = coalesce(nullif(trim(p_handled_by), ''), handled_by)
   where id = p_issue_id and status in ('reported', 'in_progress', 'reopened')
   returning reporter_id into v_reporter;
  if not found then raise exception 'Issue cannot be marked done now'; end if;

  if p_photo_path is not null then
    insert into public.issue_photos (issue_id, kind, source, storage_path, uploaded_by)
    values (p_issue_id, 'done', 'camera', p_photo_path, auth.uid());
  end if;

  insert into public.issue_events (issue_id, actor_id, event) values (p_issue_id, auth.uid(), 'done');
  if v_reporter is not null then
    insert into public.notifications (user_id, issue_id, message)
    values (v_reporter, p_issue_id,
            'Your issue was marked done. Please confirm with a photo, or tell us it is still broken.');
  end if;
end $$;

-- Reporter confirms the fix with a live photo. This is what makes it "resolved".
create function public.confirm_fixed(p_issue_id uuid, p_photo_path text) returns void
language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  perform public.assert_active();
  if not public.photo_path_ok(p_photo_path) then raise exception 'Confirmation photo required'; end if;

  update public.issues
     set status = 'resolved', closed_at = now(), auto_close_at = null
   where id = p_issue_id and reporter_id = auth.uid() and status = 'done'
   returning id into v_id;
  if v_id is null then raise exception 'Only the reporter can confirm an issue that is marked done'; end if;

  insert into public.issue_photos (issue_id, kind, source, storage_path, uploaded_by)
  values (p_issue_id, 'confirm', 'camera', p_photo_path, auth.uid());
  insert into public.issue_events (issue_id, actor_id, event) values (p_issue_id, auth.uid(), 'resolved');
end $$;

-- Reporter says "still broken" with a new live photo.
-- First reopen goes to the HOD. A second reopen is also flagged for admin review.
create function public.reopen_issue(p_issue_id uuid, p_photo_path text) returns void
language plpgsql security definer set search_path = public as $$
declare v_dept uuid; v_count int;
begin
  perform public.assert_active();
  if not public.photo_path_ok(p_photo_path) then raise exception 'New photo required to reopen'; end if;

  update public.issues
     set status = 'reopened', reopen_count = reopen_count + 1,
         admin_review = (reopen_count + 1 >= 2) or admin_review,
         closed_at = null, auto_close_at = null
   where id = p_issue_id and reporter_id = auth.uid() and status in ('done', 'auto_closed')
   returning department_id, reopen_count into v_dept, v_count;
  if v_dept is null then raise exception 'Only the reporter can reopen a done or auto-closed issue'; end if;

  -- The photo row gets the database time, which is always later than done_at.
  insert into public.issue_photos (issue_id, kind, source, storage_path, uploaded_by)
  values (p_issue_id, 'reopen', 'camera', p_photo_path, auth.uid());
  insert into public.issue_events (issue_id, actor_id, event) values (p_issue_id, auth.uid(), 'reopened');

  insert into public.notifications (user_id, issue_id, message)
  select p.id, p_issue_id, 'An issue in your department was reopened (disputed).'
    from public.profiles p where p.role = 'hod' and p.department_id = v_dept;
end $$;

-- HOD (or admin) leaves a short note on a disputed issue.
create function public.hod_reply(p_issue_id uuid, p_note text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.can_manage_issue(p_issue_id) then raise exception 'Not allowed'; end if;
  if p_note is null or length(trim(p_note)) = 0 or length(p_note) > 500 then
    raise exception 'Note must be 1 to 500 characters';
  end if;
  insert into public.issue_events (issue_id, actor_id, event, note)
  values (p_issue_id, auth.uid(), 'hod_note', trim(p_note));
end $$;

-- ---------- 5b. Moderation (admin only) ----------
-- Ban: blocks all student writes and stops the same email from signing up again.
create function public.ban_user(p_user_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if public.app_role() is distinct from 'admin' then raise exception 'Not allowed'; end if;
  update public.profiles set banned = true where id = p_user_id;
  insert into public.blocked_emails (email)
  select lower(email) from auth.users where id = p_user_id
  on conflict do nothing;
end $$;

-- Unban by email, because a banned person may already have deleted their account.
create function public.unban_user(p_email text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if public.app_role() is distinct from 'admin' then raise exception 'Not allowed'; end if;
  delete from public.blocked_emails where email = lower(trim(p_email));
  update public.profiles set banned = false
   where id in (select id from auth.users where lower(email) = lower(trim(p_email)));
end $$;

-- Hide (or unhide) an abusive or wrong report from the public board.
create function public.hide_issue(p_issue_id uuid, p_hidden boolean default true) returns void
language plpgsql security definer set search_path = public as $$
begin
  if public.app_role() is distinct from 'admin' then raise exception 'Not allowed'; end if;
  update public.issues set hidden = p_hidden where id = p_issue_id;
  insert into public.issue_events (issue_id, actor_id, event)
  values (p_issue_id, auth.uid(), case when p_hidden then 'hidden' else 'unhidden' end);
end $$;

-- ---------- 6. Scheduled jobs (run by pg_cron, not callable by clients) ----------
create function public.auto_close_expired() returns void
language plpgsql security definer set search_path = public as $$
begin
  with closed as (
    update public.issues
       set status = 'auto_closed', closed_at = now()
     where status = 'done' and auto_close_at < now()
    returning id, reporter_id
  ), ev as (
    insert into public.issue_events (issue_id, event)
    select id, 'auto_closed' from closed
    returning 1
  )
  insert into public.notifications (user_id, issue_id, message)
  select reporter_id, id, 'Your issue was auto-closed without confirmation.' from closed
   where reporter_id is not null;
end $$;

create function public.send_fix_reminders() returns void
language plpgsql security definer set search_path = public as $$
begin
  with due as (
    select i.id, i.reporter_id, n.tag
      from public.issues i
     cross join (values ('reminder_day1', interval '1 day'),
                        ('reminder_day2', interval '2 days')) as n(tag, delay)
     where i.status = 'done'
       and i.reporter_id is not null
       and now() >= i.done_at + n.delay
       and not exists (select 1 from public.issue_events e
                        where e.issue_id = i.id and e.event = n.tag
                          and e.created_at >= i.done_at)
  ), ev as (
    insert into public.issue_events (issue_id, event)
    select id, tag from due
    returning 1
  )
  insert into public.notifications (user_id, issue_id, message)
  select reporter_id, id,
         'Is your issue really fixed? Confirm with a photo or say it is still broken. It auto-closes after 3 days.'
    from due;
end $$;

-- Turn pg_cron on first (Dashboard > Database > Extensions), then run:
--   select cron.schedule('auto-close-issues', '*/30 * * * *', 'select public.auto_close_expired()');
--   select cron.schedule('fix-reminders',     '0 * * * *',    'select public.send_fix_reminders()');

-- ---------- 7. Public views (no reporter identity) ----------
create view public.public_issues as
select i.id,
       i.category_id, c.name as category,
       i.location_id, l.block, l.floor, l.room,
       i.department_id, d.name as department,
       i.description, i.status, i.handled_by,
       i.created_at, i.in_progress_at, i.done_at, i.closed_at,
       i.reopen_count,
       1 + (select count(*) from public.me_too m where m.issue_id = i.id)::int as report_count,
       floor(extract(epoch from (coalesce(i.closed_at, now()) - i.created_at)) / 86400)::int as days_open
  from public.issues i
  join public.categories c on c.id = i.category_id
  join public.locations  l on l.id = i.location_id
  join public.departments d on d.id = i.department_id
 where not i.hidden;

create view public.public_issue_photos as
select p.id, p.issue_id, p.kind, p.source, p.storage_path, p.created_at
  from public.issue_photos p
  join public.issues i on i.id = p.issue_id and not i.hidden;

-- ---------- 8. Row Level Security ----------
alter table public.profiles      enable row level security;
alter table public.issues        enable row level security;
alter table public.issue_photos  enable row level security;
alter table public.issue_events  enable row level security;
alter table public.me_too        enable row level security;
alter table public.notifications enable row level security;
alter table public.departments   enable row level security;
alter table public.categories    enable row level security;
alter table public.locations     enable row level security;
alter table public.allowed_email_domains enable row level security;  -- no policy = nobody reads it
alter table public.blocked_emails enable row level security;         -- same

create policy lookups_departments on public.departments for select to anon, authenticated using (true);
create policy lookups_categories  on public.categories  for select to anon, authenticated using (true);
create policy lookups_locations   on public.locations   for select to anon, authenticated using (true);

create policy profiles_own on public.profiles for select to authenticated
  using (id = auth.uid() or public.app_role() = 'admin');

create policy issues_read on public.issues for select to authenticated
  using (reporter_id = auth.uid()
         or public.app_role() = 'admin'
         or (public.app_role() = 'hod' and department_id = public.app_department()));

-- Photos and events are readable exactly when the parent issue is readable.
create policy photos_read on public.issue_photos for select to authenticated
  using (exists (select 1 from public.issues i where i.id = issue_id));
create policy events_read on public.issue_events for select to authenticated
  using (exists (select 1 from public.issues i where i.id = issue_id));

create policy me_too_own on public.me_too for select to authenticated using (user_id = auth.uid());

create policy notifications_own_read   on public.notifications for select to authenticated
  using (user_id = auth.uid());
create policy notifications_own_update on public.notifications for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------- 9. Privileges ----------
-- Start from nothing, then grant only what the app needs.
revoke all on all tables    in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;

grant select on public.departments, public.categories, public.locations to anon, authenticated;
grant select on public.public_issues, public.public_issue_photos        to anon, authenticated;
grant select on public.profiles, public.issues, public.issue_photos,
                public.issue_events, public.me_too, public.notifications to authenticated;
grant update (read) on public.notifications to authenticated;

-- Functions the app may call. The cron functions are deliberately not granted.
grant execute on function public.app_role()                     to authenticated;
grant execute on function public.app_department()               to authenticated;
grant execute on function public.can_manage_issue(uuid)         to authenticated;
grant execute on function public.photo_path_ok(text)            to authenticated;
grant execute on function public.submit_issue(uuid, uuid, text, text, public.photo_source) to authenticated;
grant execute on function public.add_me_too(uuid)               to authenticated;
grant execute on function public.mark_in_progress(uuid, text)   to authenticated;
grant execute on function public.mark_done(uuid, text, text)    to authenticated;
grant execute on function public.confirm_fixed(uuid, text)      to authenticated;
grant execute on function public.reopen_issue(uuid, text)       to authenticated;
grant execute on function public.hod_reply(uuid, text)          to authenticated;
grant execute on function public.ban_user(uuid)                 to authenticated;  -- admin check inside
grant execute on function public.unban_user(text)               to authenticated;  -- admin check inside
grant execute on function public.hide_issue(uuid, boolean)      to authenticated;  -- admin check inside

-- ---------- 10. Storage (photos) ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('issue-photos', 'issue-photos', true, 1048576, array['image/jpeg', 'image/png'])
on conflict (id) do nothing;

-- Logged-in users can upload only into their own folder: <user id>/<file>,
-- and at most 40 files per rolling day (stops storage spam).
create policy "issue photos: upload to own folder" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'issue-photos'
              and (storage.foldername(name))[1] = auth.uid()::text
              and (select count(*) from storage.objects o
                    where o.bucket_id = 'issue-photos'
                      and (storage.foldername(o.name))[1] = auth.uid()::text
                      and o.created_at > now() - interval '1 day') < 40);

create policy "issue photos: public read" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'issue-photos');

-- ---------- 11. Realtime ----------
-- In-app notifications arrive live (rows are filtered by RLS to their owner).
-- The public board reads the views above, so it refetches or polls every 30 s.
alter publication supabase_realtime add table public.notifications;

-- ---------- 12. Seed data (EDIT these to match the real college) ----------
insert into public.departments (name) values
  ('CSE'), ('IT'), ('ECE'), ('EE'), ('ME'), ('Administration');  -- Administration = default owner for shared areas

insert into public.categories (name) values
  ('Fan'), ('Light'), ('Water / Tap'), ('Projector'), ('Furniture'), ('Other');

-- Placeholder places. Replace with real blocks, floors and rooms.
insert into public.locations (block, floor, room, department_id)
select 'Main Block', '1st floor', 'Room 101', id from public.departments where name = 'CSE';
insert into public.locations (block, floor, room, department_id)
select 'Main Block', '1st floor', 'Corridor', id from public.departments where name = 'Administration';
insert into public.locations (block, floor, room, department_id)
select 'Main Block', 'Ground', 'Canteen', id from public.departments where name = 'Administration';

-- ---------- 13. Mock HOD accounts for the demo ----------
-- 1) insert into public.allowed_email_domains values ('demo.local');
-- 2) Dashboard > Authentication > Users > Add user: hod.cse@demo.local (set a password)
-- 3) Then promote it:
--    update public.profiles
--       set role = 'hod', display_name = 'HOD (CSE)',
--           department_id = (select id from public.departments where name = 'CSE')
--     where id = (select id from auth.users where email = 'hod.cse@demo.local');
-- Admin: same, with role = 'admin'.
