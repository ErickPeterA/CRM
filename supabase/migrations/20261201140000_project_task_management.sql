-- Checklists para tarefas e suporte à gestão manual da EAP.
create table if not exists execution_task_checklist_items (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references execution_project_tasks(id) on delete cascade,
  title text not null check (length(trim(title)) between 1 and 500),
  completed boolean not null default false,
  sequence integer not null check (sequence > 0),
  completed_by uuid references users(id) on delete set null,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  unique(task_id,sequence)
);

create index if not exists execution_task_checklist_task_idx on execution_task_checklist_items(task_id,sequence);
