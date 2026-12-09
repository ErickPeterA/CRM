-- Colaboracao, push, lembretes e templates avancados.
alter table execution_task_comments
  add column if not exists parent_comment_id uuid references execution_task_comments(id) on delete cascade;

create table if not exists execution_task_comment_mentions (
  comment_id uuid not null references execution_task_comments(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  primary key(comment_id,user_id)
);
create table if not exists execution_task_followers (
  task_id uuid not null references execution_project_tasks(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  followed_at timestamptz not null default now(),
  primary key(task_id,user_id)
);
create table if not exists user_push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  user_agent text,
  created_at timestamptz not null default now(),
  last_used_at timestamptz not null default now()
);
create table if not exists user_project_notification_preferences (
  user_id uuid primary key references users(id) on delete cascade,
  in_app_enabled boolean not null default true,
  push_enabled boolean not null default true,
  mentions boolean not null default true,
  assignments boolean not null default true,
  comments_on_followed boolean not null default true,
  task_reminders boolean not null default true,
  event_reminders boolean not null default true,
  overdue boolean not null default true,
  quiet_hours_start time,
  quiet_hours_end time,
  updated_at timestamptz not null default now()
);
create table if not exists execution_reminder_deliveries (
  dedupe_key text not null,
  user_id uuid not null references users(id) on delete cascade,
  channel text not null check(channel in ('in_app','push')),
  status text not null check(status in ('sent','failed','skipped')),
  details jsonb not null default '{}',
  created_at timestamptz not null default now(),
  primary key(dedupe_key,user_id,channel)
);

create table if not exists execution_project_templates (
  id uuid primary key default gen_random_uuid(),
  name text not null check(length(trim(name)) between 2 and 200),
  description text not null default '',
  version integer not null default 1 check(version>0),
  status text not null default 'active' check(status in ('draft','active','inactive')),
  source_project_id uuid references execution_projects(id) on delete set null,
  content jsonb not null,
  created_by uuid references users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(name,version)
);
create table if not exists execution_task_templates (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null default '',
  content jsonb not null,
  created_by uuid references users(id) on delete set null,
  created_at timestamptz not null default now()
);
create table if not exists execution_recurring_projects (
  id uuid primary key default gen_random_uuid(),
  template_id uuid not null references execution_project_templates(id) on delete cascade,
  name_pattern text not null,
  recurrence_rule text not null check(recurrence_rule in ('weekly','monthly','quarterly','yearly')),
  next_run_date date not null,
  owner_user_id uuid references users(id) on delete set null,
  enabled boolean not null default true,
  created_by uuid references users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists execution_mentions_user_idx on execution_task_comment_mentions(user_id);
create index if not exists execution_followers_user_idx on execution_task_followers(user_id);
create index if not exists execution_templates_status_idx on execution_project_templates(status,updated_at desc);
