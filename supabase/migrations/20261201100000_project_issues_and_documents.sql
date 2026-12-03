-- Problemas, impedimentos e documentos do workspace de projetos.
create table if not exists execution_project_issues (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references execution_projects(id) on delete cascade,
  task_id uuid references execution_project_tasks(id) on delete set null,
  code text not null,
  title text not null check (length(trim(title)) between 2 and 240),
  description text not null default '',
  status text not null default 'open' check (status in ('open','in_progress','resolved','closed','cancelled')),
  severity text not null default 'medium' check (severity in ('low','medium','high','critical')),
  category text not null default 'impediment' check (category in ('impediment','risk','quality','scope','client','technical','other')),
  owner_user_id uuid references users(id) on delete set null,
  reporter_user_id uuid references users(id) on delete set null,
  due_date date,
  resolution text,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(project_id,code)
);

create table if not exists execution_project_documents (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references execution_projects(id) on delete cascade,
  task_id uuid references execution_project_tasks(id) on delete set null,
  issue_id uuid references execution_project_issues(id) on delete set null,
  name text not null,
  mime_type text not null,
  size_bytes bigint not null check (size_bytes > 0 and size_bytes <= 10485760),
  data bytea not null,
  category text not null default 'document' check (category in ('document','evidence','deliverable','meeting','approval','other')),
  visibility text not null default 'internal' check (visibility in ('internal','client')),
  version integer not null default 1 check (version > 0),
  description text,
  uploaded_by uuid references users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists execution_issues_project_status_idx on execution_project_issues(project_id,status);
create index if not exists execution_issues_owner_idx on execution_project_issues(owner_user_id,status);
create index if not exists execution_documents_project_idx on execution_project_documents(project_id,created_at desc);
create index if not exists execution_documents_task_idx on execution_project_documents(task_id) where task_id is not null;
