import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import type { PortfolioServiceRecord, ProposalServiceRecord } from './domain.types'
import { requirePermission } from './auth.server'
import { query, transaction } from './db.server'

const code = z.string().trim().min(2).max(40).regex(/^[A-Z0-9][A-Z0-9_-]*$/)
const productSchema = z.object({
  code,
  name: z.string().trim().min(2).max(240),
  relation: z.string().trim().min(1).max(120),
  dependency: z.string().trim().max(500),
  description: z.string().trim().max(4000),
  standaloneSale: z.string().trim().max(120).default('Não informado'),
  scope: z.array(z.string().trim().min(1).max(1000)).max(100).default([]),
  deliverables: z.array(z.string().trim().min(1).max(1000)).max(100).default([]),
  conclusionCriteria: z.string().trim().max(4000).default(''),
  prospectingQuestions: z.array(z.string().trim().min(1).max(1000)).max(100).default([]),
})
const serviceSchema = z.object({
  code,
  name: z.string().trim().min(2).max(200),
  vertical: z.string().trim().min(2).max(120),
  role: z.string().trim().max(200),
  description: z.string().trim().max(4000),
  notes: z.string().trim().max(4000),
  products: z.array(productSchema).max(500),
})

const serviceInput = serviceSchema.omit({ products: true }).extend({ id: z.string().uuid().optional() })
const productInput = productSchema.extend({ serviceId: z.string().uuid() })

const executionTemplateSchema = z.object({
  version: z.string().trim().max(120).default(''),
  status: z.enum(['draft', 'in_review', 'approved', 'inactive']).default('draft'),
  sourcePages: z.array(z.number().int().positive()).max(500).default([]),
  overview: z.record(z.string(), z.string().max(20000)),
  phases: z.array(z.object({
    code: z.string().trim().min(1).max(40),
    name: z.string().trim().min(1).max(240),
    fields: z.record(z.string(), z.string().max(20000)),
  })).max(200),
  tasks: z.array(z.object({
    code: z.string().trim().min(1).max(80),
    name: z.string().trim().min(1).max(240),
    fields: z.record(z.string(), z.string().max(20000)),
  })).max(2000),
})

const versionContext = z.object({ serviceId: z.string().uuid(), productId: z.string().uuid() })
const changeSummary = z.string().trim().max(500).default('')

export const listPortfolioServices = createServerFn({ method: 'GET' }).handler(async () => {
  await requirePermission('catalog.read')
  return (await query<PortfolioServiceRecord>(`
    select s.id,s.code,s.name,s.vertical,s.role,s.description,s.notes,s.status,s.updated_at,
      coalesce(json_agg(json_build_object(
        'id',p.id,'code',p.code,'name',p.name,'description',p.description,'status',p.status,
        'standalone_sale',p.standalone_sale,'scope',p.scope,'deliverables',p.deliverables,
        'conclusion_criteria',p.conclusion_criteria,'prospecting_questions',p.prospecting_questions,
        'relation',sp.relation,'dependency_rule',sp.dependency_rule,'sequence',sp.sequence,
        'updated_at',p.updated_at,'has_execution_template',exists(
          select 1 from portfolio_product_execution_templates et
          where et.product_id=p.id and et.status<>'inactive'
        )
      ) order by sp.sequence) filter (where p.id is not null),'[]'::json) as products
    from portfolio_services s
    left join portfolio_service_products sp on sp.service_id=s.id
    left join portfolio_products p on p.id=sp.product_id and p.archived_at is null
    where s.archived_at is null
    group by s.id
    order by s.vertical,s.code
  `)).rows
})

export const listProposalServices = createServerFn({ method: 'GET' }).handler(async () => {
  await requirePermission('catalog.read')
  return (await query<ProposalServiceRecord>(`
    select id,code,name,vertical,description
    from portfolio_services
    where archived_at is null and status='active'
    order by vertical,code
  `)).rows
})

export const getPortfolioService = createServerFn({ method: 'GET' })
  .validator(z.object({ id: z.string().uuid() }))
  .handler(async ({ data }) => {
    await requirePermission('catalog.read')
    const services = (await query<PortfolioServiceRecord>(`
      select s.id,s.code,s.name,s.vertical,s.role,s.description,s.notes,s.status,
        coalesce(json_agg(json_build_object(
          'id',p.id,'code',p.code,'name',p.name,'description',p.description,'status',p.status,
          'standalone_sale',p.standalone_sale,'scope',p.scope,'deliverables',p.deliverables,
          'conclusion_criteria',p.conclusion_criteria,'prospecting_questions',p.prospecting_questions,
          'relation',sp.relation,'dependency_rule',sp.dependency_rule,'sequence',sp.sequence
        ) order by sp.sequence) filter (where p.id is not null),'[]'::json) as products
      from portfolio_services s
      left join portfolio_service_products sp on sp.service_id=s.id
      left join portfolio_products p on p.id=sp.product_id and p.archived_at is null
      where s.id=$1 and s.archived_at is null
      group by s.id
    `, [data.id])).rows
    if (!services[0]) throw new Error('NOT_FOUND')
    return services[0]
  })

export const getPortfolioProduct = createServerFn({ method: 'GET' })
  .validator(z.object({ serviceId: z.string().uuid(), productId: z.string().uuid() }))
  .handler(async ({ data }) => {
    await requirePermission('catalog.read')
    const result = await query<{
      id:string; code:string; name:string; description:string; status:'draft'|'active'|'inactive'
      standalone_sale:string; scope:string[]; deliverables:string[]; conclusion_criteria:string
      prospecting_questions:string[]; relation:string; dependency_rule:string|null; sequence:number
      service_id:string; service_code:string; service_name:string; vertical:string
      execution_template:{version:string;status:'draft'|'in_review'|'approved'|'inactive';sourcePages:number[];overview:Record<string,string>;phases:{code:string;name:string;fields:Record<string,string>}[];tasks:{code:string;name:string;fields:Record<string,string>}[]}|null
    }>(`
      select p.id,p.code,p.name,p.description,p.status,p.standalone_sale,p.scope,p.deliverables,
        p.conclusion_criteria,p.prospecting_questions,sp.relation,sp.dependency_rule,sp.sequence,
        s.id as service_id,s.code as service_code,s.name as service_name,s.vertical,et.content as execution_template
      from portfolio_service_products sp
      join portfolio_services s on s.id=sp.service_id and s.archived_at is null
      join portfolio_products p on p.id=sp.product_id and p.archived_at is null
      left join lateral (select content from portfolio_product_execution_templates where product_id=p.id and status<>'inactive' order by created_at desc limit 1) et on true
      where s.id=$1 and p.id=$2
    `, [data.serviceId, data.productId])
    if (!result.rows[0]) throw new Error('NOT_FOUND')
    return result.rows[0]
  })

export const importPortfolio = createServerFn({ method: 'POST' })
  .validator(z.object({ services: z.array(serviceSchema).min(1).max(200) }))
  .handler(async ({ data }) => {
    const actor = await requirePermission('catalog.write')
    return transaction(async (client) => {
      let productsCount = 0
      for (const service of data.services) {
        const savedService = await client.query<{ id: string }>(`
          insert into portfolio_services(code,name,vertical,role,description,notes,status,created_by)
          values($1,$2,$3,$4,$5,$6,'active',$7)
          on conflict(code) do update set name=excluded.name,vertical=excluded.vertical,role=excluded.role,
            description=excluded.description,notes=excluded.notes,status='active',archived_at=null,updated_at=now()
          returning id
        `, [service.code, service.name, service.vertical, service.role || null, service.description, service.notes || null, actor.id])
        const serviceId = savedService.rows[0].id
        await client.query('delete from portfolio_service_products where service_id=$1', [serviceId])

        for (const [index, product] of service.products.entries()) {
          const savedProduct = await client.query<{ id: string }>(`
            insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status,created_by)
            values($1,$2,$3,$4,$5::jsonb,$6::jsonb,$7,$8::jsonb,'active',$9)
            on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,
              scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,
              status='active',archived_at=null,updated_at=now()
            returning id
          `, [product.code, product.name, product.description, product.standaloneSale, JSON.stringify(product.scope), JSON.stringify(product.deliverables), product.conclusionCriteria, JSON.stringify(product.prospectingQuestions), actor.id])
          await client.query(`
            insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
            values($1,$2,$3,$4,$5)
          `, [serviceId, savedProduct.rows[0].id, product.relation, product.dependency || null, index + 1])
          productsCount += 1
        }
      }
      await client.query(`insert into audit_logs(actor_user_id,entity_type,entity_id,action,new_values)
        values($1,'portfolio_import','pdf','imported',$2::jsonb)`, [actor.id, JSON.stringify({ services: data.services.length, products: productsCount })])
      return { services: data.services.length, products: productsCount }
    })
  })

export const savePortfolioService = createServerFn({ method: 'POST' }).validator(serviceInput).handler(async ({ data }) => {
  const actor = await requirePermission('catalog.write')
  return transaction(async (client) => {
    const result = data.id
      ? await client.query<{ id: string }>(`update portfolio_services set code=$1,name=$2,vertical=$3,role=$4,description=$5,notes=$6,updated_at=now() where id=$7 and archived_at is null returning id`, [data.code, data.name, data.vertical, data.role || null, data.description, data.notes || null, data.id])
      : await client.query<{ id: string }>(`insert into portfolio_services(code,name,vertical,role,description,notes,status,created_by) values($1,$2,$3,$4,$5,$6,'active',$7) returning id`, [data.code, data.name, data.vertical, data.role || null, data.description, data.notes || null, actor.id])
    if (!result.rows[0]) throw new Error('NOT_FOUND')
    await client.query(`insert into audit_logs(actor_user_id,entity_type,entity_id,action,new_values) values($1,'portfolio_service',$2,$3,$4::jsonb)`, [actor.id, result.rows[0].id, data.id ? 'updated' : 'created', JSON.stringify({ code: data.code, name: data.name })])
    return { id: result.rows[0].id }
  })
})

export const savePortfolioProduct = createServerFn({ method: 'POST' }).validator(productInput).handler(async ({ data }) => {
  const actor = await requirePermission('catalog.write')
  return transaction(async (client) => {
    const service = await client.query('select 1 from portfolio_services where id=$1 and archived_at is null', [data.serviceId])
    if (!service.rowCount) throw new Error('NOT_FOUND')
    const product = await client.query<{ id: string }>(`
      insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status,created_by)
      values($1,$2,$3,$4,$5::jsonb,$6::jsonb,$7,$8::jsonb,'active',$9)
      on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,
        scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,
        status='active',archived_at=null,updated_at=now()
      returning id
    `, [data.code, data.name, data.description, data.standaloneSale, JSON.stringify(data.scope), JSON.stringify(data.deliverables), data.conclusionCriteria, JSON.stringify(data.prospectingQuestions), actor.id])
    const sequence = (await client.query<{ sequence: number }>('select coalesce(max(sequence),0)+1 as sequence from portfolio_service_products where service_id=$1', [data.serviceId])).rows[0].sequence
    await client.query(`
      insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
      values($1,$2,$3,$4,$5)
      on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,updated_at=now()
    `, [data.serviceId, product.rows[0].id, data.relation, data.dependency || null, sequence])
    await client.query(`insert into audit_logs(actor_user_id,entity_type,entity_id,action,new_values) values($1,'portfolio_product',$2,'created',$3::jsonb)`, [actor.id, product.rows[0].id, JSON.stringify({ code: data.code, name: data.name, service_id: data.serviceId })])
    return { id: product.rows[0].id }
  })
})

export type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue }
export type PortfolioTemplateHistoryItem = {
  id: string
  kind: 'commercial' | 'execution'
  version: string
  status: string
  change_summary: string | null
  created_at: string
  author_name: string | null
  content: JsonValue
}

export const getPortfolioTemplateHistory = createServerFn({ method: 'GET' })
  .validator(versionContext.extend({ kind: z.enum(['commercial', 'execution']) }))
  .handler(async ({ data }) => {
    await requirePermission('catalog.read')
    if (data.kind === 'commercial') {
      return (await query<PortfolioTemplateHistoryItem>(`
        select v.id,'commercial'::text as kind,v.version::text as version,'saved'::text as status,
          v.change_summary,v.created_at,u.name as author_name,v.content
        from portfolio_product_commercial_versions v
        left join users u on u.id=v.created_by
        where v.product_id=$1 and v.service_id=$2
        order by v.version desc
      `, [data.productId, data.serviceId])).rows
    }
    return (await query<PortfolioTemplateHistoryItem>(`
      select v.id,'execution'::text as kind,v.version,v.status,v.change_summary,v.created_at,
        u.name as author_name,v.content
      from portfolio_product_execution_templates v
      left join users u on u.id=v.created_by
      where v.product_id=$1
      order by v.created_at desc
    `, [data.productId])).rows
  })

export const saveCommercialTemplateVersion = createServerFn({ method: 'POST' })
  .validator(versionContext.extend({ template: productSchema, changeSummary }))
  .handler(async ({ data }) => {
    const actor = await requirePermission('catalog.write')
    return transaction(async (client) => {
      const current = await client.query(`
        select p.id from portfolio_products p
        join portfolio_service_products sp on sp.product_id=p.id
        where p.id=$1 and sp.service_id=$2 and p.archived_at is null for update
      `, [data.productId, data.serviceId])
      if (!current.rowCount) throw new Error('NOT_FOUND')
      await client.query(`
        update portfolio_products set code=$1,name=$2,description=$3,standalone_sale=$4,scope=$5::jsonb,
          deliverables=$6::jsonb,conclusion_criteria=$7,prospecting_questions=$8::jsonb,updated_at=now()
        where id=$9
      `, [data.template.code, data.template.name, data.template.description, data.template.standaloneSale,
        JSON.stringify(data.template.scope), JSON.stringify(data.template.deliverables), data.template.conclusionCriteria,
        JSON.stringify(data.template.prospectingQuestions), data.productId])
      await client.query(`update portfolio_service_products set relation=$1,dependency_rule=$2,updated_at=now()
        where service_id=$3 and product_id=$4`, [data.template.relation, data.template.dependency || null, data.serviceId, data.productId])
      const version = (await client.query<{ version: number }>(`
        select coalesce(max(version),0)+1 as version from portfolio_product_commercial_versions
        where product_id=$1 and service_id=$2
      `, [data.productId, data.serviceId])).rows[0].version
      const content = { ...data.template }
      await client.query(`insert into portfolio_product_commercial_versions
        (product_id,service_id,version,content,change_summary,created_by) values($1,$2,$3,$4::jsonb,$5,$6)`,
      [data.productId, data.serviceId, version, JSON.stringify(content), data.changeSummary || null, actor.id])
      await client.query(`insert into audit_logs(actor_user_id,entity_type,entity_id,action,new_values)
        values($1,'portfolio_commercial_template',$2,'version_created',$3::jsonb)`,
      [actor.id, data.productId, JSON.stringify({ version, service_id: data.serviceId, change_summary: data.changeSummary })])
      return { version: String(version) }
    })
  })

export const saveExecutionTemplateVersion = createServerFn({ method: 'POST' })
  .validator(versionContext.extend({ template: executionTemplateSchema, changeSummary }))
  .handler(async ({ data }) => {
    const actor = await requirePermission('catalog.write')
    return transaction(async (client) => {
      const product = await client.query('select id from portfolio_products where id=$1 and archived_at is null for update', [data.productId])
      if (!product.rowCount) throw new Error('NOT_FOUND')
      const sequence = (await client.query<{ count: string }>('select count(*)::text as count from portfolio_product_execution_templates where product_id=$1', [data.productId])).rows[0].count
      const version = `v${Number(sequence) + 1}`
      const content = { ...data.template, version }
      await client.query(`insert into portfolio_product_execution_templates
        (product_id,version,status,source_version,source_pages,content,change_summary,created_by)
        values($1,$2,$3,$4,$5,$6::jsonb,$7,$8)`,
      [data.productId, version, data.template.status, data.template.version || 'manual', data.template.sourcePages,
        JSON.stringify(content), data.changeSummary || null, actor.id])
      await client.query(`insert into audit_logs(actor_user_id,entity_type,entity_id,action,new_values)
        values($1,'portfolio_execution_template',$2,'version_created',$3::jsonb)`,
      [actor.id, data.productId, JSON.stringify({ version, service_id: data.serviceId, change_summary: data.changeSummary })])
      return { version }
    })
  })
