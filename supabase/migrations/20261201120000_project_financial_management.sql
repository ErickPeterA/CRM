-- Gestão financeira e faturamento dos projetos.
alter table execution_projects
  add column if not exists billing_model text not null default 'fixed' check (billing_model in ('fixed','hourly','internal')),
  add column if not exists hourly_rate numeric(12,2) not null default 0 check (hourly_rate >= 0),
  add column if not exists hourly_cost numeric(12,2) not null default 0 check (hourly_cost >= 0);

create index if not exists execution_projects_financial_idx on execution_projects(status,billing_model) where archived_at is null;
