-- Regras simples de automação por projeto.
create table if not exists execution_project_automation_rules (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references execution_projects(id) on delete cascade,
  name text not null check (length(trim(name)) between 2 and 160),
  trigger_type text not null check (trigger_type in ('task_status_changed')),
  condition_value text not null check (condition_value in ('todo','in_progress','in_review','blocked','done','cancelled')),
  action_type text not null check (action_type in ('set_project_health','set_task_priority','notify_owner')),
  action_value text,
  enabled boolean not null default true,
  created_by uuid references users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists execution_automation_project_idx on execution_project_automation_rules(project_id,enabled);
