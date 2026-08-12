-- Adds completion-time tracking to tasks, so admins can tell whether a
-- finished task landed on or before its deadline vs after it.
-- Safe to re-run.

alter table public.tasks add column if not exists completed_at timestamptz;

-- Backfill: for tasks already marked Done before this column existed, use
-- their last-updated time as a reasonable estimate of when they finished.
update public.tasks
set completed_at = updated_at
where status = 'Done' and completed_at is null;
