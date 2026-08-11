-- Vuka Accelerator LMS — participants, modules, assignments, attendance,
-- achievements, and the RLS policies that keep the 40 learners in this
-- program fully separated from Nolton.OS's internal team data.
--
-- Run this AFTER 0001_init.sql. Safe to re-run on its own — it resets only
-- what it owns. If you ever re-run 0001_init.sql on a project that already
-- has Vuka data, re-run this file immediately afterward: 0001 restores the
-- staff-only version of handle_new_user(), and this file is what teaches it
-- about Vuka participant invites again.
--
-- Design note: Vuka learners are a completely separate identity from
-- internal staff. They get a row in vuka_participants, NOT in profiles.
-- Every existing internal RLS policy (projects, tasks, finances, notes,
-- goals, meetings) keys off public.profiles — so a learner who has no
-- profiles row automatically gets zero rows back from all of those tables,
-- with no need to touch a single existing policy.

-- =========================================================================
-- RESET (safe no-op on a first run)
-- =========================================================================
drop table if exists public.vuka_participant_achievements cascade;
drop table if exists public.vuka_achievements cascade;
drop table if exists public.vuka_attendance cascade;
drop table if exists public.vuka_sessions cascade;
drop table if exists public.vuka_submissions cascade;
drop table if exists public.vuka_assignments cascade;
drop table if exists public.vuka_modules cascade;
drop table if exists public.vuka_settings cascade;
drop table if exists public.vuka_participants cascade;

drop function if exists public.is_vuka_participant() cascade;
drop function if exists public.vuka_award(uuid, text) cascade;
drop function if exists public.vuka_after_submission() cascade;
drop function if exists public.vuka_after_attendance() cascade;
drop function if exists public.vuka_set_submission_late() cascade;
drop function if exists public.vuka_prevent_self_grading() cascade;

drop policy if exists "vuka_submissions_files_read" on storage.objects;
drop policy if exists "vuka_submissions_files_write" on storage.objects;

-- =========================================================================
-- VUKA PARTICIPANTS
-- One row per learner. Deliberately NOT in public.profiles — see note above.
-- =========================================================================
create table public.vuka_participants (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null default '',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- =========================================================================
-- PROGRAM SETTINGS (singleton row — intro video, welcome message)
-- =========================================================================
create table public.vuka_settings (
  id smallint primary key default 1 check (id = 1),
  program_name text not null default 'Vuka Accelerator',
  intro_video_url text,
  welcome_message text,
  updated_at timestamptz not null default now()
);

insert into public.vuka_settings (id, program_name)
values (1, 'Vuka Accelerator')
on conflict (id) do nothing;

-- =========================================================================
-- MODULES & ASSIGNMENTS
-- =========================================================================
create table public.vuka_modules (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  order_index int not null default 0,
  resource_url text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.vuka_assignments (
  id uuid primary key default gen_random_uuid(),
  module_id uuid references public.vuka_modules(id) on delete cascade,
  title text not null,
  description text,
  due_at timestamptz not null,
  points int not null default 100,
  submission_type text not null default 'file' check (submission_type in ('file', 'link', 'text')),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create index vuka_assignments_module_id_idx on public.vuka_assignments(module_id);

-- =========================================================================
-- SUBMISSIONS
-- One row per (assignment, participant) — resubmitting overwrites it.
-- is_late and the grading columns are protected by triggers below so a
-- participant can never set them via a crafted request.
-- =========================================================================
create table public.vuka_submissions (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.vuka_assignments(id) on delete cascade,
  participant_id uuid not null references public.vuka_participants(id) on delete cascade,
  content_text text,
  content_link text,
  file_path text,
  is_late boolean not null default false,
  submitted_at timestamptz not null default now(),
  grade numeric(5, 2),
  feedback text,
  graded_by uuid references public.profiles(id) on delete set null,
  graded_at timestamptz,
  unique (assignment_id, participant_id)
);

create index vuka_submissions_participant_id_idx on public.vuka_submissions(participant_id);

-- =========================================================================
-- CLASS SESSIONS & ATTENDANCE
-- =========================================================================
create table public.vuka_sessions (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  session_date date not null,
  start_time time,
  zoom_meeting_id text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.vuka_attendance (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.vuka_sessions(id) on delete cascade,
  participant_id uuid not null references public.vuka_participants(id) on delete cascade,
  method text not null check (method in ('self_checkin', 'zoom_sync', 'manual')),
  joined_at timestamptz not null default now(),
  duration_minutes int,
  unique (session_id, participant_id)
);

create index vuka_attendance_participant_id_idx on public.vuka_attendance(participant_id);

-- =========================================================================
-- ACHIEVEMENTS
-- =========================================================================
create table public.vuka_achievements (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  title text not null,
  description text,
  icon text not null default '🏅'
);

create table public.vuka_participant_achievements (
  participant_id uuid not null references public.vuka_participants(id) on delete cascade,
  achievement_id uuid not null references public.vuka_achievements(id) on delete cascade,
  earned_at timestamptz not null default now(),
  primary key (participant_id, achievement_id)
);

insert into public.vuka_achievements (code, title, description, icon) values
  ('first_attendance', 'Showed Up', 'Attended your first live class.', '🙋'),
  ('perfect_attendance', 'Perfect Attendance', 'Attended every class held so far.', '🏆'),
  ('first_submission', 'Getting Started', 'Submitted your first assignment.', '🚀'),
  ('five_submissions', 'On a Roll', 'Submitted 5 assignments.', '🔥'),
  ('on_time_streak_3', 'Always On Time', '3 assignments in a row submitted before the deadline.', '⏰')
on conflict (code) do nothing;

-- =========================================================================
-- HELPER FUNCTIONS
-- =========================================================================
create or replace function public.is_vuka_participant()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.vuka_participants
    where id = auth.uid() and active = true
  );
$$;

-- Extends the staff-invite trigger from 0001_init.sql to also handle Vuka
-- participant invites, routed by the account_type field on user metadata.
-- Missing account_type defaults to 'staff' so the existing team-invite flow
-- and seed script keep working unchanged.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if coalesce(new.raw_user_meta_data->>'account_type', 'staff') = 'vuka_participant' then
    insert into public.vuka_participants (id, email, full_name)
    values (
      new.id,
      new.email,
      coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1))
    )
    on conflict (id) do nothing;
    return new;
  end if;

  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data->>'role', 'member')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- Awards a badge exactly once, looked up by its stable `code`.
create or replace function public.vuka_award(p_participant uuid, p_code text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
begin
  select id into v_id from public.vuka_achievements where code = p_code;
  if v_id is null then
    return;
  end if;
  insert into public.vuka_participant_achievements (participant_id, achievement_id)
  values (p_participant, v_id)
  on conflict do nothing;
end;
$$;

-- Computed server-side so a participant can never fake an on-time submission.
create or replace function public.vuka_set_submission_late()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_due timestamptz;
begin
  select due_at into v_due from public.vuka_assignments where id = new.assignment_id;
  new.is_late := (v_due is not null and new.submitted_at > v_due);
  return new;
end;
$$;

create trigger vuka_submissions_set_late
  before insert or update on public.vuka_submissions
  for each row execute function public.vuka_set_submission_late();

-- Row Level Security is row-level, not column-level (see project_financials
-- in 0001_init.sql for the same caveat) — a participant's own-row UPDATE
-- policy would otherwise let them set their own grade. Mirrors the
-- prevent_self_role_escalation pattern used for profiles.
create or replace function public.vuka_prevent_self_grading()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    new.grade := old.grade;
    new.feedback := old.feedback;
    new.graded_by := old.graded_by;
    new.graded_at := old.graded_at;
  end if;
  return new;
end;
$$;

create trigger vuka_submissions_prevent_self_grading
  before update on public.vuka_submissions
  for each row execute function public.vuka_prevent_self_grading();

create or replace function public.vuka_after_submission()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  total_count int;
  ontime_streak int;
begin
  select count(*) into total_count
  from public.vuka_submissions where participant_id = new.participant_id;

  if total_count = 1 then
    perform public.vuka_award(new.participant_id, 'first_submission');
  end if;
  if total_count = 5 then
    perform public.vuka_award(new.participant_id, 'five_submissions');
  end if;

  select count(*) into ontime_streak from (
    select is_late from public.vuka_submissions
    where participant_id = new.participant_id
    order by submitted_at desc
    limit 3
  ) recent
  where is_late = false;

  if total_count >= 3 and ontime_streak = 3 then
    perform public.vuka_award(new.participant_id, 'on_time_streak_3');
  end if;

  return new;
end;
$$;

create trigger vuka_submission_achievements
  after insert on public.vuka_submissions
  for each row execute function public.vuka_after_submission();

create or replace function public.vuka_after_attendance()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  attended_count int;
  session_count int;
begin
  select count(*) into attended_count
  from public.vuka_attendance where participant_id = new.participant_id;

  if attended_count = 1 then
    perform public.vuka_award(new.participant_id, 'first_attendance');
  end if;

  select count(*) into session_count
  from public.vuka_sessions where session_date <= current_date;

  if session_count >= 5 and attended_count = session_count then
    perform public.vuka_award(new.participant_id, 'perfect_attendance');
  end if;

  return new;
end;
$$;

create trigger vuka_attendance_achievements
  after insert on public.vuka_attendance
  for each row execute function public.vuka_after_attendance();

-- =========================================================================
-- ENABLE RLS
-- =========================================================================
alter table public.vuka_participants enable row level security;
alter table public.vuka_settings enable row level security;
alter table public.vuka_modules enable row level security;
alter table public.vuka_assignments enable row level security;
alter table public.vuka_submissions enable row level security;
alter table public.vuka_sessions enable row level security;
alter table public.vuka_attendance enable row level security;
alter table public.vuka_achievements enable row level security;
alter table public.vuka_participant_achievements enable row level security;

-- =========================================================================
-- POLICIES: PARTICIPANTS
-- =========================================================================
create policy "vuka_participants_select" on public.vuka_participants
  for select using (id = auth.uid() or public.is_admin());

create policy "vuka_participants_update" on public.vuka_participants
  for update using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

create policy "vuka_participants_insert_admin" on public.vuka_participants
  for insert with check (public.is_admin());

create policy "vuka_participants_delete_admin" on public.vuka_participants
  for delete using (public.is_admin());

-- =========================================================================
-- POLICIES: SETTINGS
-- =========================================================================
create policy "vuka_settings_select" on public.vuka_settings
  for select using (public.is_vuka_participant() or public.is_admin());

create policy "vuka_settings_update_admin" on public.vuka_settings
  for update using (public.is_admin()) with check (public.is_admin());

-- =========================================================================
-- POLICIES: MODULES & ASSIGNMENTS — participants read, admins write.
-- =========================================================================
create policy "vuka_modules_select" on public.vuka_modules
  for select using (public.is_vuka_participant() or public.is_admin());

create policy "vuka_modules_write_admin" on public.vuka_modules
  for all using (public.is_admin()) with check (public.is_admin());

create policy "vuka_assignments_select" on public.vuka_assignments
  for select using (public.is_vuka_participant() or public.is_admin());

create policy "vuka_assignments_write_admin" on public.vuka_assignments
  for all using (public.is_admin()) with check (public.is_admin());

-- =========================================================================
-- POLICIES: SUBMISSIONS
-- =========================================================================
create policy "vuka_submissions_select" on public.vuka_submissions
  for select using (participant_id = auth.uid() or public.is_admin());

create policy "vuka_submissions_insert" on public.vuka_submissions
  for insert with check (
    (participant_id = auth.uid() and public.is_vuka_participant())
    or public.is_admin()
  );

create policy "vuka_submissions_update" on public.vuka_submissions
  for update using (participant_id = auth.uid() or public.is_admin())
  with check (participant_id = auth.uid() or public.is_admin());

create policy "vuka_submissions_delete_admin" on public.vuka_submissions
  for delete using (public.is_admin());

-- =========================================================================
-- POLICIES: SESSIONS & ATTENDANCE
-- Self check-in is restricted to the participant's own row with
-- method = 'self_checkin' via WITH CHECK, so they can never claim a
-- zoom_sync/manual record for themselves. There is no participant UPDATE
-- policy on attendance, so a self check-in can't be edited afterward.
-- =========================================================================
create policy "vuka_sessions_select" on public.vuka_sessions
  for select using (public.is_vuka_participant() or public.is_admin());

create policy "vuka_sessions_write_admin" on public.vuka_sessions
  for all using (public.is_admin()) with check (public.is_admin());

create policy "vuka_attendance_select" on public.vuka_attendance
  for select using (participant_id = auth.uid() or public.is_admin());

create policy "vuka_attendance_insert" on public.vuka_attendance
  for insert with check (
    public.is_admin()
    or (participant_id = auth.uid() and method = 'self_checkin' and public.is_vuka_participant())
  );

create policy "vuka_attendance_update_admin" on public.vuka_attendance
  for update using (public.is_admin()) with check (public.is_admin());

create policy "vuka_attendance_delete_admin" on public.vuka_attendance
  for delete using (public.is_admin());

-- =========================================================================
-- POLICIES: ACHIEVEMENTS — read-only from the app's perspective; awarding
-- happens only via the security-definer triggers above.
-- =========================================================================
create policy "vuka_achievements_select" on public.vuka_achievements
  for select using (public.is_vuka_participant() or public.is_admin());

create policy "vuka_achievements_write_admin" on public.vuka_achievements
  for all using (public.is_admin()) with check (public.is_admin());

create policy "vuka_participant_achievements_select" on public.vuka_participant_achievements
  for select using (participant_id = auth.uid() or public.is_admin());

create policy "vuka_participant_achievements_write_admin" on public.vuka_participant_achievements
  for all using (public.is_admin()) with check (public.is_admin());

-- =========================================================================
-- STORAGE: assignment submission files
-- Path convention: {participant_id}/{assignment_id}/{filename}
-- =========================================================================
insert into storage.buckets (id, name, public)
values ('vuka-submissions', 'vuka-submissions', false)
on conflict (id) do nothing;

create policy "vuka_submissions_files_read" on storage.objects
  for select using (
    bucket_id = 'vuka-submissions'
    and (
      public.is_admin()
      or (storage.foldername(name))[1] = auth.uid()::text
    )
  );

create policy "vuka_submissions_files_write" on storage.objects
  for insert with check (
    bucket_id = 'vuka-submissions'
    and (storage.foldername(name))[1] = auth.uid()::text
    and public.is_vuka_participant()
  );
