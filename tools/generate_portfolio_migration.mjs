import fs from 'node:fs'

const [input, output] = process.argv.slice(2)
if (!input || !output) throw new Error('Usage: node tools/generate_portfolio_migration.mjs input.json output.sql')
const portfolio = JSON.parse(fs.readFileSync(input, 'utf8'))
const sqlString = (value) => `'${String(value ?? '').replaceAll("'", "''")}'`
const nullable = (value) => value && value !== '—' ? sqlString(value) : 'null'
const json = (value) => `${sqlString(JSON.stringify(value))}::jsonb`

const statements = [`-- Complemento do Cadastro Mestre do Portfólio VG v${portfolio.version}.`,
`alter table portfolio_products add column if not exists standalone_sale text not null default 'Não informado';`,
`alter table portfolio_products add column if not exists scope jsonb not null default '[]'::jsonb;`,
`alter table portfolio_products add column if not exists deliverables jsonb not null default '[]'::jsonb;`,
`alter table portfolio_products add column if not exists conclusion_criteria text not null default '';`,
`alter table portfolio_products add column if not exists prospecting_questions jsonb not null default '[]'::jsonb;`,
`alter table portfolio_products drop constraint if exists portfolio_products_scope_array;`,
`alter table portfolio_products add constraint portfolio_products_scope_array check (jsonb_typeof(scope) = 'array');`,
`alter table portfolio_products drop constraint if exists portfolio_products_deliverables_array;`,
`alter table portfolio_products add constraint portfolio_products_deliverables_array check (jsonb_typeof(deliverables) = 'array');`,
`alter table portfolio_products drop constraint if exists portfolio_products_prospecting_questions_array;`,
`alter table portfolio_products add constraint portfolio_products_prospecting_questions_array check (jsonb_typeof(prospecting_questions) = 'array');`,
``, `-- Carga idempotente validada: ${portfolio.services.length} Serviços e ${portfolio.services.flatMap((s) => s.products).length} Produtos.`]

for (const service of portfolio.services) {
  statements.push(`insert into portfolio_services(code,name,vertical,role,description,notes,status)
values(${sqlString(service.code)},${sqlString(service.name)},${sqlString(service.vertical)},${nullable(service.role)},${sqlString(service.description)},${nullable(service.notes)},'active')
on conflict(code) do update set name=excluded.name,vertical=excluded.vertical,role=excluded.role,description=excluded.description,notes=excluded.notes,status='active',archived_at=null,updated_at=now();`)
  statements.push(`delete from portfolio_service_products using portfolio_services s where portfolio_service_products.service_id=s.id and s.code=${sqlString(service.code)};`)

  for (const [index, product] of service.products.entries()) {
    statements.push(`insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values(${sqlString(product.code)},${sqlString(product.name)},${sqlString(product.description)},${sqlString(product.standalone_sale)},${json(product.scope)},${json(product.deliverables)},${sqlString(product.conclusion_criteria)},${json(product.questions)},'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();`)
    statements.push(`insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,${sqlString(product.relation)},${nullable(product.dependency)},${index + 1}
from portfolio_services s cross join portfolio_products p where s.code=${sqlString(service.code)} and p.code=${sqlString(product.code)}
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();`)
  }
}

fs.writeFileSync(output, `${statements.join('\n\n')}\n`, 'utf8')
console.log(`Generated ${output}`)
