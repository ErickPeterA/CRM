-- Permissoes individuais permitem que o administrador escolha os modulos de cada usuario.
create table if not exists user_permissions (
  user_id uuid not null references users(id) on delete cascade,
  permission_id uuid not null references permissions(id) on delete cascade,
  granted_by uuid references users(id) on delete set null,
  granted_at timestamptz not null default now(),
  primary key (user_id, permission_id)
);

create index if not exists idx_user_permissions_permission on user_permissions(permission_id);

insert into permissions (code, description) values
  ('module.processos', 'Acessar o módulo Processos'),
  ('module.crm', 'Acessar o módulo CRM'),
  ('module.contratos', 'Acessar o módulo Contratos'),
  ('module.projetos', 'Acessar o módulo Projetos e Execução')
on conflict (code) do nothing;

insert into role_permissions (role_id, permission_id)
select r.id, p.id from roles r cross join permissions p
where r.code = 'administrator' and p.code like 'module.%'
on conflict do nothing;
