-- Workspace de Projetos e Execução, inspirado na hierarquia operacional do Zoho Projects.
create table if not exists execution_projects (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null check (length(trim(name)) between 2 and 240),
  description text not null default '',
  client_id uuid references clients(id) on delete restrict,
  product_id uuid references portfolio_products(id) on delete restrict,
  template_version_id uuid references portfolio_product_execution_templates(id) on delete set null,
  owner_user_id uuid references users(id) on delete set null,
  status text not null default 'planning' check (status in ('planning','active','on_hold','completed','cancelled')),
  health text not null default 'on_track' check (health in ('on_track','attention','at_risk','blocked')),
  priority text not null default 'medium' check (priority in ('low','medium','high','critical')),
  start_date date,
  due_date date,
  progress integer not null default 0 check (progress between 0 and 100),
  planned_hours numeric(12,2) not null default 0 check (planned_hours >= 0),
  budget numeric(14,2) check (budget >= 0),
  visibility text not null default 'internal' check (visibility in ('internal','client')),
  created_by uuid references users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz,
  check (due_date is null or start_date is null or due_date >= start_date)
);

create table if not exists execution_project_members (
  project_id uuid not null references execution_projects(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  role text not null default 'member' check (role in ('owner','manager','member','reviewer','viewer')),
  allocation_percent integer check (allocation_percent between 0 and 100),
  joined_at timestamptz not null default now(),
  primary key (project_id,user_id)
);

create table if not exists execution_project_phases (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references execution_projects(id) on delete cascade,
  code text not null,
  name text not null,
  description text not null default '',
  status text not null default 'pending' check (status in ('pending','active','completed','blocked')),
  sequence integer not null check (sequence > 0),
  start_date date,
  due_date date,
  progress integer not null default 0 check (progress between 0 and 100),
  acceptance_criteria text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(project_id,code), unique(project_id,sequence)
);

create table if not exists execution_project_tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references execution_projects(id) on delete cascade,
  phase_id uuid references execution_project_phases(id) on delete set null,
  parent_task_id uuid references execution_project_tasks(id) on delete cascade,
  code text not null,
  name text not null,
  description text not null default '',
  instructions text not null default '',
  status text not null default 'todo' check (status in ('todo','in_progress','in_review','blocked','done','cancelled')),
  priority text not null default 'medium' check (priority in ('low','medium','high','critical')),
  assignee_user_id uuid references users(id) on delete set null,
  reviewer_user_id uuid references users(id) on delete set null,
  start_date date,
  due_date date,
  planned_hours numeric(10,2) not null default 0 check (planned_hours >= 0),
  progress integer not null default 0 check (progress between 0 and 100),
  evidence_required text,
  evidence_url text,
  acceptance_criteria text,
  completed_at timestamptz,
  sequence integer not null check (sequence > 0),
  template_fields jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(project_id,code)
);

create table if not exists execution_task_dependencies (
  predecessor_task_id uuid not null references execution_project_tasks(id) on delete cascade,
  successor_task_id uuid not null references execution_project_tasks(id) on delete cascade,
  dependency_type text not null default 'finish_to_start' check (dependency_type in ('finish_to_start','start_to_start','finish_to_finish','start_to_finish')),
  lag_days integer not null default 0,
  created_at timestamptz not null default now(),
  primary key(predecessor_task_id,successor_task_id),
  check (predecessor_task_id <> successor_task_id)
);

create table if not exists execution_task_comments (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references execution_project_tasks(id) on delete cascade,
  author_user_id uuid references users(id) on delete set null,
  body text not null check (length(trim(body)) between 1 and 10000),
  created_at timestamptz not null default now(),
  edited_at timestamptz
);

create table if not exists execution_time_logs (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references execution_projects(id) on delete cascade,
  task_id uuid references execution_project_tasks(id) on delete cascade,
  user_id uuid not null references users(id) on delete restrict,
  work_date date not null default current_date,
  hours numeric(8,2) not null check (hours > 0 and hours <= 24),
  description text not null default '',
  billable boolean not null default true,
  approval_status text not null default 'pending' check (approval_status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);

create table if not exists execution_project_activity (
  id bigserial primary key,
  project_id uuid not null references execution_projects(id) on delete cascade,
  task_id uuid references execution_project_tasks(id) on delete cascade,
  actor_user_id uuid references users(id) on delete set null,
  action text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists execution_projects_status_idx on execution_projects(status) where archived_at is null;
create index if not exists execution_projects_owner_idx on execution_projects(owner_user_id) where archived_at is null;
create index if not exists execution_tasks_project_status_idx on execution_project_tasks(project_id,status);
create index if not exists execution_tasks_assignee_idx on execution_project_tasks(assignee_user_id,status);
create index if not exists execution_time_logs_project_idx on execution_time_logs(project_id,work_date desc);
create index if not exists execution_activity_project_idx on execution_project_activity(project_id,created_at desc);
