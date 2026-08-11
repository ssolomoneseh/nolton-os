-- Nolton Project OS — initial schema, roles, and Row Level Security policies
-- Run this in the Supabase SQL editor against your project. Safe to re-run:
-- it starts by dropping anything from a previous partial run, then rebuilds
-- everything fresh, so it will not fail with "relation already exists".

-- =========================================================================
-- RESET (safe no-op on a brand-new project; clears a partial previous run)
-- =========================================================================
drop table if exists public.meeting_attendees cascade;
drop table if exists public.meetings cascade;
drop table if exists public.workplan_imports cascade;
drop table if exists public.notes cascade;
drop table if exists public.goals cascade;
drop table if exists public.expenses cascade;
drop table if exists public.invoices cascade;
drop table if exists public.invoice_counters cascade;
drop table if exists public.tasks cascade;
drop table if exists public.project_financials cascade;
drop table if exists public.project_members cascade;
drop table if exists public.projects cascade;
drop table if exists public.profiles cascade;

drop function if exists public.handle_new_user() cascade;
drop function if exists public.is_admin() cascade;
drop function if exists public.is_active_user() cascade;
drop function if exists public.can_see_project(uuid) cascade;
drop function if exists public.next_invoice_number() cascade;
drop function if exists public.prevent_self_role_escalation() cascade;

drop policy if exists "workplans_admin_lead_read" on storage.objects;
drop policy if exists "workplans_admin_lead_write" on storage.objects;

-- =========================================================================
-- EXTENSIONS
-- =========================================================================
create extension if not exists "pgcrypto";

-- =========================================================================
-- ENUM-LIKE CHECK DOMAINS (plain text + check constraints, easy to extend)
-- =========================================================================

-- =========================================================================
-- PROFILES
-- One row per auth.users row. role drives every permission check in the app.
-- =========================================================================
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null default '',
  role text not null default 'member' check (role in ('admin', 'member')),
  title text,
  focus_areas text[] not null default '{}',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Auto-create a profile row whenever a new auth user is created (e.g. via invite).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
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

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =========================================================================
-- PROJECTS
-- =========================================================================
create table public.projects (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  client text not null,
  status text not null default 'Proposal' check (status in ('Proposal', 'Active', 'On Hold', 'Completed')),
  lead_id uuid references public.profiles(id) on delete set null,
  start_date date,
  end_date date,
  description text,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.project_members (
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  added_at timestamptz not null default now(),
  primary key (project_id, user_id)
);

-- Contract value lives in its own admin-only table (not just an admin-only
-- column) so that a member's JWT can never retrieve it, even via a direct
-- REST call to /rest/v1/projects — Postgres RLS is row-level, not
-- column-level, so this is the only way to make it truly unreachable.
create table public.project_financials (
  project_id uuid primary key references public.projects(id) on delete cascade,
  contract_value numeric(14, 2),
  currency text check (currency in ('USD', 'NGN', 'GBP', 'EUR', 'KES')),
  updated_at timestamptz not null default now()
);

-- =========================================================================
-- TASKS
-- =========================================================================
create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  title text not null,
  description text,
  assignee_id uuid references public.profiles(id) on delete set null,
  due_date date,
  priority text not null default 'Med' check (priority in ('Low', 'Med', 'High')),
  status text not null default 'To Do' check (status in ('To Do', 'In Progress', 'Done')),
  workstream text,
  is_deliverable boolean not null default false,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index tasks_project_id_idx on public.tasks(project_id);
create index tasks_assignee_id_idx on public.tasks(assignee_id);

-- =========================================================================
-- WORKPLAN IMPORTS (audit log + source file reference)
-- =========================================================================
create table public.workplan_imports (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  file_name text not null,
  storage_path text not null,
  uploaded_by uuid not null references public.profiles(id),
  uploaded_at timestamptz not null default now(),
  mode text not null default 'add' check (mode in ('add', 'replace_unstarted'))
);

-- =========================================================================
-- MEETINGS
-- =========================================================================
create table public.meetings (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  date date not null,
  start_time time,
  location text,
  agenda text,
  project_id uuid references public.projects(id) on delete set null,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);

create table public.meeting_attendees (
  id uuid primary key default gen_random_uuid(),
  meeting_id uuid not null references public.meetings(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade,
  external_name text,
  check (user_id is not null or external_name is not null)
);

-- =========================================================================
-- FINANCES (admin only)
-- =========================================================================
create table public.invoice_counters (
  year int primary key,
  last_number int not null default 0
);

create or replace function public.next_invoice_number()
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  yr int := extract(year from now())::int;
  n int;
begin
  insert into public.invoice_counters (year, last_number) values (yr, 1)
    on conflict (year) do update set last_number = public.invoice_counters.last_number + 1
    returning last_number into n;
  return 'NA-' || yr || '-' || lpad(n::text, 3, '0');
end;
$$;

create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  number text not null unique default public.next_invoice_number(),
  client text not null,
  project_id uuid references public.projects(id) on delete set null,
  amount numeric(14, 2) not null,
  currency text not null check (currency in ('USD', 'NGN', 'GBP', 'EUR', 'KES')),
  issue_date date not null default current_date,
  due_date date not null,
  status text not null default 'Draft' check (status in ('Draft', 'Sent', 'Paid', 'Overdue')),
  description text,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  description text not null,
  category text not null,
  amount numeric(14, 2) not null,
  currency text not null check (currency in ('USD', 'NGN', 'GBP', 'EUR', 'KES')),
  date date not null default current_date,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);

-- =========================================================================
-- GOALS & KPIS
-- =========================================================================
create table public.goals (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  metric_unit text not null,
  target numeric(14, 2) not null,
  current_value numeric(14, 2) not null default 0,
  quarter text not null,
  owner_id uuid references public.profiles(id) on delete set null,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);

-- =========================================================================
-- NOTES & SOPS
-- =========================================================================
create table public.notes (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null check (category in ('SOP', 'Note', 'Meeting notes', 'Template', 'Client intel')),
  body text not null default '',
  author_id uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index notes_search_idx on public.notes using gin (to_tsvector('english', title || ' ' || body));

-- =========================================================================
-- HELPER FUNCTIONS (security definer to safely check role/visibility
-- without triggering recursive RLS evaluation on profiles/projects)
-- =========================================================================
create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin' and active = true
  );
$$;

create or replace function public.is_active_user()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and active = true
  );
$$;

-- True if the current user is the admin, the project lead, an explicit
-- project member, or assigned to at least one task on the project.
create or replace function public.can_see_project(pid uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select
    public.is_active_user()
    and (
      public.is_admin()
      or exists (select 1 from public.projects where id = pid and lead_id = auth.uid())
      or exists (select 1 from public.project_members where project_id = pid and user_id = auth.uid())
      or exists (select 1 from public.tasks where project_id = pid and assignee_id = auth.uid())
    );
$$;

-- =========================================================================
-- ENABLE RLS
-- =========================================================================
alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.project_members enable row level security;
alter table public.project_financials enable row level security;
alter table public.tasks enable row level security;
alter table public.workplan_imports enable row level security;
alter table public.meetings enable row level security;
alter table public.meeting_attendees enable row level security;
alter table public.invoices enable row level security;
alter table public.expenses enable row level security;
alter table public.invoice_counters enable row level security;
alter table public.goals enable row level security;
alter table public.notes enable row level security;

-- =========================================================================
-- POLICIES: PROFILES
-- Everyone (any active authenticated user) can read the team directory.
-- Only admins can change roles/active/title/focus_areas of others.
-- A user may update their own non-role fields.
-- =========================================================================
create policy "profiles_select_all" on public.profiles
  for select using (public.is_active_user() or id = auth.uid());

create policy "profiles_update_self" on public.profiles
  for update using (id = auth.uid())
  with check (id = auth.uid());

create policy "profiles_update_admin" on public.profiles
  for update using (public.is_admin())
  with check (public.is_admin());

create policy "profiles_insert_admin" on public.profiles
  for insert with check (public.is_admin());

-- Belt-and-braces: even though the update policies above are permissive,
-- a non-admin editing their own row can never change role/active themselves.
create or replace function public.prevent_self_role_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() = old.id and not public.is_admin() then
    new.role := old.role;
    new.active := old.active;
  end if;
  return new;
end;
$$;

create trigger profiles_prevent_self_role_escalation
  before update on public.profiles
  for each row execute function public.prevent_self_role_escalation();

-- =========================================================================
-- POLICIES: PROJECTS
-- =========================================================================
create policy "projects_select_visible" on public.projects
  for select using (public.can_see_project(id));

create policy "projects_insert_admin" on public.projects
  for insert with check (public.is_admin());

create policy "projects_update_admin" on public.projects
  for update using (public.is_admin()) with check (public.is_admin());

create policy "projects_delete_admin" on public.projects
  for delete using (public.is_admin());

-- =========================================================================
-- POLICIES: PROJECT MEMBERS
-- =========================================================================
create policy "project_members_select_visible" on public.project_members
  for select using (public.can_see_project(project_id));

create policy "project_members_write_admin" on public.project_members
  for all using (public.is_admin()) with check (public.is_admin());

-- =========================================================================
-- POLICIES: PROJECT FINANCIALS — admin only, mirrors invoices/expenses.
-- =========================================================================
create policy "project_financials_admin_only" on public.project_financials
  for all using (public.is_admin()) with check (public.is_admin());

-- =========================================================================
-- POLICIES: TASKS
-- Admins: full access. Members: read tasks on visible projects; create/update
-- tasks on projects they belong to; only admins can delete.
-- =========================================================================
create policy "tasks_select_visible" on public.tasks
  for select using (public.can_see_project(project_id));

create policy "tasks_insert_visible" on public.tasks
  for insert with check (public.can_see_project(project_id));

create policy "tasks_update_visible" on public.tasks
  for update using (public.can_see_project(project_id))
  with check (public.can_see_project(project_id));

create policy "tasks_delete_admin" on public.tasks
  for delete using (public.is_admin());

-- =========================================================================
-- POLICIES: WORKPLAN IMPORTS
-- Only admins or the project lead can see/create import records.
-- =========================================================================
create policy "workplan_imports_select" on public.workplan_imports
  for select using (
    public.is_admin()
    or exists (select 1 from public.projects where id = project_id and lead_id = auth.uid())
  );

create policy "workplan_imports_insert" on public.workplan_imports
  for insert with check (
    public.is_admin()
    or exists (select 1 from public.projects where id = project_id and lead_id = auth.uid())
  );

-- =========================================================================
-- POLICIES: MEETINGS
-- Every active user can see meeting rows (title/time/location are shared).
-- The API layer strips `agenda` server-side for project-linked meetings
-- when the requester cannot see that project — see src/lib/data/meetings.ts.
-- =========================================================================
create policy "meetings_select_all" on public.meetings
  for select using (public.is_active_user());

create policy "meetings_insert_active" on public.meetings
  for insert with check (public.is_active_user() and created_by = auth.uid());

create policy "meetings_update_own_or_admin" on public.meetings
  for update using (public.is_admin() or created_by = auth.uid())
  with check (public.is_admin() or created_by = auth.uid());

create policy "meetings_delete_own_or_admin" on public.meetings
  for delete using (public.is_admin() or created_by = auth.uid());

create policy "meeting_attendees_select_all" on public.meeting_attendees
  for select using (public.is_active_user());

create policy "meeting_attendees_write" on public.meeting_attendees
  for all using (
    public.is_admin()
    or exists (select 1 from public.meetings where id = meeting_id and created_by = auth.uid())
  )
  with check (
    public.is_admin()
    or exists (select 1 from public.meetings where id = meeting_id and created_by = auth.uid())
  );

-- =========================================================================
-- POLICIES: FINANCES — admin only, full stop. Members get zero rows and
-- any direct API call fails RLS, so there is nothing to leak.
-- =========================================================================
create policy "invoices_admin_only" on public.invoices
  for all using (public.is_admin()) with check (public.is_admin());

create policy "expenses_admin_only" on public.expenses
  for all using (public.is_admin()) with check (public.is_admin());

create policy "invoice_counters_admin_only" on public.invoice_counters
  for all using (public.is_admin()) with check (public.is_admin());

-- =========================================================================
-- POLICIES: GOALS
-- Everyone can view. Owner or admin can update. Only admins create/delete.
-- =========================================================================
create policy "goals_select_all" on public.goals
  for select using (public.is_active_user());

create policy "goals_insert_admin" on public.goals
  for insert with check (public.is_admin());

create policy "goals_update_owner_or_admin" on public.goals
  for update using (public.is_admin() or owner_id = auth.uid())
  with check (public.is_admin() or owner_id = auth.uid());

create policy "goals_delete_admin" on public.goals
  for delete using (public.is_admin());

-- =========================================================================
-- POLICIES: NOTES
-- Everyone can read, except "Client intel" which is admin-only.
-- Everyone can create. Only the author or an admin can edit/delete.
-- =========================================================================
create policy "notes_select" on public.notes
  for select using (
    public.is_active_user() and (category != 'Client intel' or public.is_admin())
  );

create policy "notes_insert" on public.notes
  for insert with check (
    public.is_active_user()
    and author_id = auth.uid()
    and (category != 'Client intel' or public.is_admin())
  );

create policy "notes_update_author_or_admin" on public.notes
  for update using (public.is_admin() or author_id = auth.uid())
  with check (public.is_admin() or author_id = auth.uid());

create policy "notes_delete_author_or_admin" on public.notes
  for delete using (public.is_admin() or author_id = auth.uid());

-- =========================================================================
-- STORAGE: workplan source files
-- =========================================================================
insert into storage.buckets (id, name, public)
values ('workplans', 'workplans', false)
on conflict (id) do nothing;

create policy "workplans_admin_lead_read" on storage.objects
  for select using (
    bucket_id = 'workplans'
    and (
      public.is_admin()
      or exists (
        select 1 from public.projects
        where lead_id = auth.uid()
          and id::text = (storage.foldername(name))[1]
      )
    )
  );

create policy "workplans_admin_lead_write" on storage.objects
  for insert with check (
    bucket_id = 'workplans'
    and (
      public.is_admin()
      or exists (
        select 1 from public.projects
        where lead_id = auth.uid()
          and id::text = (storage.foldername(name))[1]
      )
    )
  );
