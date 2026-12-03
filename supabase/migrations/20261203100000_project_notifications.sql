-- Central persistente de notificações operacionais de projetos.
create table if not exists execution_project_notifications (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references execution_projects(id) on delete cascade,
  user_id uuid references users(id) on delete cascade,
  task_id uuid references execution_project_tasks(id) on delete cascade,
  issue_id uuid references execution_project_issues(id) on delete cascade,
  kind text not null check (kind in ('task_overdue','task_due_soon','issue_critical','approval_pending','assignment','system')),
  title text not null,
  message text not null default '',
  dedupe_key text not null,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  unique(user_id,dedupe_key)
);

create index if not exists execution_notifications_user_idx on execution_project_notifications(user_id,read_at,created_at desc);
