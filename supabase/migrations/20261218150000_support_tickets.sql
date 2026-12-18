insert into permissions (code, description)
values ('module.suporte', 'Acessar a central de chamados da equipe DEV')
on conflict (code) do nothing;

create table support_tickets (
  id uuid primary key default gen_random_uuid(),
  source_system text not null check (source_system ~ '^[a-z][a-z0-9_-]{1,63}$'),
  request_key uuid not null,
  request_hash text not null,
  requester_name text not null,
  requester_email citext not null,
  subject text not null,
  description text not null,
  type text not null check (type in ('problem','question','improvement')),
  priority text not null check (priority in ('low','normal','high','urgent')),
  status text not null default 'open' check (status in ('open','review','waiting','resolved')),
  assigned_to uuid references users(id) on delete set null,
  source_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (source_system, request_key)
);

create index support_tickets_queue_idx on support_tickets (created_at, id);
create index support_tickets_filters_idx on support_tickets (source_system, status, priority, created_at);

create table support_ticket_events (
  id bigint generated always as identity primary key,
  ticket_id uuid not null references support_tickets(id) on delete restrict,
  actor_id uuid references users(id) on delete set null,
  kind text not null check (kind in ('created','updated','comment','reply')),
  body text,
  changes jsonb not null default '{}',
  created_at timestamptz not null default now(),
  check ((kind in ('comment','reply')) = (body is not null))
);
create index support_ticket_events_history_idx on support_ticket_events (ticket_id, id);

-- Reserva metadados para armazenamento privado futuro. Nenhuma rota de upload é exposta.
create table support_ticket_attachments (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references support_tickets(id) on delete restrict,
  original_name text not null,
  media_type text not null,
  byte_size bigint not null check (byte_size > 0),
  private_object_key text not null unique,
  created_at timestamptz not null default now()
);
create index support_ticket_attachments_ticket_idx on support_ticket_attachments (ticket_id);

-- As tabelas são acessadas exclusivamente pelo papel de backend do Resulta.
alter table support_tickets enable row level security;
alter table support_ticket_events enable row level security;
alter table support_ticket_attachments enable row level security;
