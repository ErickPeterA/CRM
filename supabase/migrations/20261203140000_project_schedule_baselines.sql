-- Baselines imutáveis do cronograma para comparação planejado x realizado.
create table if not exists execution_project_baselines (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references execution_projects(id) on delete cascade,
  name text not null check (length(trim(name)) between 2 and 160),
  snapshot jsonb not null,
  created_by uuid references users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists execution_baselines_project_idx on execution_project_baselines(project_id,created_at desc);
