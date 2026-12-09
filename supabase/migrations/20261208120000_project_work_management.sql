-- Trabalho global, marcos e recursos avancados de tarefas.
alter table execution_project_phases
  add column if not exists owner_user_id uuid references users(id) on delete set null,
  add column if not exists visibility text not null default 'internal'
    check (visibility in ('internal','client')),
  add column if not exists archived_at timestamptz;

alter table execution_project_tasks
  add column if not exists tags text[] not null default '{}',
  add column if not exists reminder_at timestamptz,
  add column if not exists recurrence_rule text,
  add column if not exists archived_at timestamptz;

create table if not exists execution_task_timers (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references execution_project_tasks(id) on delete cascade,
  project_id uuid not null references execution_projects(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  started_at timestamptz not null default now(),
  stopped_at timestamptz,
  created_time_log_id uuid references execution_time_logs(id) on delete set null
);

create unique index if not exists execution_task_timers_one_running_per_user
  on execution_task_timers(user_id) where stopped_at is null;
create index if not exists execution_tasks_active_due_idx
  on execution_project_tasks(due_date,status) where archived_at is null;
create index if not exists execution_phases_active_idx
  on execution_project_phases(project_id,status) where archived_at is null;

