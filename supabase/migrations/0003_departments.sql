-- Departments: organizes people and projects into Projects, Communications,
-- Business Development and Partnerships, and Admin. Purely organizational —
-- it does not change who can see what; project/task visibility still works
-- exactly as before (project lead/member/assignee). Safe to re-run.

create table if not exists public.departments (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz not null default now()
);

insert into public.departments (name) values
  ('Projects'),
  ('Communications'),
  ('Business Development and Partnerships'),
  ('Admin')
on conflict (name) do nothing;

alter table public.profiles add column if not exists department_id uuid references public.departments(id) on delete set null;
alter table public.projects add column if not exists department_id uuid references public.departments(id) on delete set null;

alter table public.departments enable row level security;

drop policy if exists "departments_select_all" on public.departments;
create policy "departments_select_all" on public.departments
  for select using (public.is_active_user());

drop policy if exists "departments_admin_write" on public.departments;
create policy "departments_admin_write" on public.departments
  for all using (public.is_admin()) with check (public.is_admin());

-- Extend the existing self-role-escalation guard so a non-admin also can't
-- reassign their own department (org placement is an admin decision).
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
    new.department_id := old.department_id;
  end if;
  return new;
end;
$$;
