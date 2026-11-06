-- Cadastro Mestre do módulo Processos: Serviço (macro) e Produto (micro).
create table if not exists portfolio_services (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-Z0-9][A-Z0-9_-]*$'),
  name text not null check (length(trim(name)) between 2 and 200),
  vertical text not null,
  role text,
  description text not null default '',
  notes text,
  status product_status not null default 'active',
  created_by uuid references users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz
);

create table if not exists portfolio_products (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-Z0-9][A-Z0-9_-]*$'),
  name text not null check (length(trim(name)) between 2 and 240),
  description text not null default '',
  status product_status not null default 'active',
  created_by uuid references users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz
);

create table if not exists portfolio_service_products (
  service_id uuid not null references portfolio_services(id) on delete cascade,
  product_id uuid not null references portfolio_products(id) on delete restrict,
  relation text not null default 'Opcional',
  dependency_rule text,
  sequence integer not null check (sequence > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (service_id, product_id),
  unique (service_id, sequence)
);

create index if not exists portfolio_services_vertical_idx on portfolio_services(vertical) where archived_at is null;
create index if not exists portfolio_products_status_idx on portfolio_products(status) where archived_at is null;
create index if not exists portfolio_service_products_product_idx on portfolio_service_products(product_id);
