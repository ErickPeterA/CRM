-- Calendario, financeiro e automacoes operacionais.
create table if not exists execution_project_events (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references execution_projects(id) on delete cascade,
  task_id uuid references execution_project_tasks(id) on delete set null,
  title text not null check (length(trim(title)) between 2 and 240),
  description text not null default '',
  event_type text not null default 'event' check (event_type in ('event','meeting','deadline')),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  location text,
  meeting_url text,
  recurrence_rule text check (recurrence_rule in ('daily','weekly','monthly')),
  reminder_minutes integer check (reminder_minutes is null or reminder_minutes between 0 and 43200),
  organizer_user_id uuid references users(id) on delete set null,
  created_by uuid references users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at >= starts_at)
);
create table if not exists execution_project_event_attendees (
  event_id uuid not null references execution_project_events(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  response_status text not null default 'pending' check (response_status in ('pending','accepted','declined')),
  primary key(event_id,user_id)
);

create table if not exists execution_project_expenses (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references execution_projects(id) on delete cascade,
  task_id uuid references execution_project_tasks(id) on delete set null,
  category text not null,
  description text not null,
  amount numeric(14,2) not null check (amount > 0),
  expense_date date not null default current_date,
  billable boolean not null default false,
  approval_status text not null default 'pending' check (approval_status in ('pending','approved','rejected')),
  submitted_by uuid references users(id) on delete set null,
  reviewed_by uuid references users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
create table if not exists execution_project_invoices (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references execution_projects(id) on delete cascade,
  number text not null unique,
  description text not null default '',
  amount numeric(14,2) not null check (amount > 0),
  issue_date date not null default current_date,
  due_date date,
  status text not null default 'draft' check (status in ('draft','issued','paid','overdue','cancelled')),
  paid_at timestamptz,
  created_by uuid references users(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table execution_project_automation_rules
  drop constraint if exists execution_project_automation_rules_trigger_type_check;
alter table execution_project_automation_rules
  drop constraint if exists execution_project_automation_rules_condition_value_check;
alter table execution_project_automation_rules
  drop constraint if exists execution_project_automation_rules_action_type_check;
alter table execution_project_automation_rules
  add column if not exists condition_field text not null default 'status',
  add column if not exists condition_operator text not null default 'equals',
  add column if not exists delay_minutes integer not null default 0 check (delay_minutes between 0 and 525600);
alter table execution_project_automation_rules
  add constraint execution_project_automation_rules_trigger_type_check
    check (trigger_type in ('task_status_changed','task_created','task_overdue')),
  add constraint execution_project_automation_rules_action_type_check
    check (action_type in ('set_project_health','set_task_priority','notify_owner','assign_project_owner','create_followup_task'));

create table if not exists execution_project_automation_runs (
  id bigserial primary key,
  rule_id uuid references execution_project_automation_rules(id) on delete set null,
  project_id uuid not null references execution_projects(id) on delete cascade,
  task_id uuid references execution_project_tasks(id) on delete set null,
  status text not null check (status in ('success','failed','skipped')),
  details jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index if not exists execution_events_start_idx on execution_project_events(starts_at);
create index if not exists execution_expenses_project_idx on execution_project_expenses(project_id,expense_date desc);
create index if not exists execution_invoices_project_idx on execution_project_invoices(project_id,status);
create index if not exists execution_automation_runs_project_idx on execution_project_automation_runs(project_id,created_at desc);
