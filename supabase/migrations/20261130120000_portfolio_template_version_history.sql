-- Histórico imutável dos templates comercial e de execução do portfólio.
create table if not exists portfolio_product_commercial_versions (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references portfolio_products(id) on delete cascade,
  service_id uuid not null references portfolio_services(id) on delete cascade,
  version integer not null check (version > 0),
  content jsonb not null,
  change_summary text,
  created_by uuid references users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (product_id, service_id, version)
);

create index if not exists portfolio_commercial_versions_history_idx
  on portfolio_product_commercial_versions(product_id, service_id, version desc);

alter table portfolio_product_execution_templates
  add column if not exists change_summary text,
  add column if not exists created_by uuid references users(id) on delete set null;

create index if not exists portfolio_execution_versions_history_idx
  on portfolio_product_execution_templates(product_id, created_at desc);

-- Registra a situação atual como versão inicial sem alterar o cadastro vigente.
insert into portfolio_product_commercial_versions(product_id, service_id, version, content, change_summary, created_by, created_at)
select p.id, sp.service_id, 1,
  jsonb_build_object(
    'code', p.code,
    'name', p.name,
    'description', p.description,
    'standaloneSale', p.standalone_sale,
    'relation', sp.relation,
    'dependency', coalesce(sp.dependency_rule, ''),
    'scope', p.scope,
    'deliverables', p.deliverables,
    'conclusionCriteria', p.conclusion_criteria,
    'prospectingQuestions', p.prospecting_questions
  ),
  'Versão inicial importada do cadastro vigente', p.created_by, p.created_at
from portfolio_products p
join portfolio_service_products sp on sp.product_id = p.id
where p.archived_at is null
on conflict (product_id, service_id, version) do nothing;
