import fs from 'node:fs'
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs'

const [input, jsonOutput, sqlOutput] = process.argv.slice(2)
if (!input || !jsonOutput || !sqlOutput) throw new Error('Usage: node tools/generate_execution_templates_from_pdf.mjs input.pdf output.json output.sql')
const document = await pdfjs.getDocument(input.replaceAll('\\', '/')).promise
const pages = []
for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber++) {
  const page = await document.getPage(pageNumber)
  const content = await page.getTextContent()
  pages.push(content.items.map((item) => item.str).join(' ').replace(/\s+/g, ' ').trim())
}

const starts = []
for (const [index, text] of pages.entries()) {
  for (const match of text.matchAll(/(EST-\d{2}-P\d{2})\s+-\s+(.{3,110}?)(?= Status do detalhamento| Versão do Template| Objetivo operacional|$)/g)) {
    if (!starts.some((item) => item.code === match[1])) starts.push({ code: match[1], name: match[2].trim(), pageIndex: index })
  }
}

const overviewLabels = ['Status do detalhamento','Versão do Template','Objetivo operacional','Resultado final esperado','Escopo vigente','Fora do escopo','Entregáveis finais','Critério final de aceite','Pré-requisitos / dependências','Entradas do cliente','Entradas internas VG','Sistemas / ferramentas','Modelos / arquivos padrão','Duração','Horas internas estimadas','Perfil responsável','Perfis de apoio (caso necessário)','Participação do cliente','Número padrão de reuniões','Marcos principais','Dependências externas','Custos diretos possíveis','Variáveis que alteram esforço/prazo']
const phaseLabels = ['Nome','Objetivo','Critério de entrada','Principais tarefas','Entregáveis / evidências','Critério de saída / marco','Duração / horas','Responsável','Participação do cliente','Dependência anterior','Riscos / pontos de atenção']
const taskLabels = ['Código da tarefa','Fase à qual pertence','Objetivo da tarefa','Descrição da tarefa','Como fazer - passo a passo','Entrada / informação necessária','Fonte da informação','Ferramenta / sistema utilizado','Modelo / template / roteiro utilizado','Responsável interno','Perfil necessário para executar','Participação do cliente','Dependências anteriores','Prazo / duração da tarefa','Horas internas estimadas','Evidência de execução','Entregável gerado','Critério de aceite / qualidade','Quem valida','Prazo esperado de validação','O que fazer em caso de reprovação / ajuste','Riscos e erros comuns','Checklist de qualidade','Pode ser automatizada no Workspace?','Automação / regra sugerida','Observações']

function fields(text, labels) {
  const found = labels.map((label) => ({ label, index: text.search(new RegExp(`${label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*:`,'i')) })).filter((item) => item.index >= 0).sort((a,b) => a.index-b.index)
  return Object.fromEntries(found.map((item,index) => {
    const start = text.indexOf(':',item.index)+1
    return [item.label,text.slice(start,found[index+1]?.index ?? text.length).trim().replace(/\s+/g,' ')]
  }))
}

const templates = starts.map((start,index) => {
  const endPage = (starts[index+1]?.pageIndex ?? pages.length) - 1
  const text = pages.slice(start.pageIndex,endPage+1).join(' ')
  const phaseStart = text.indexOf('Mapa de Fases')
  const taskStart = text.indexOf('Detalhamento das Tarefas')
  const overviewText = text.slice(0,phaseStart > 0 ? phaseStart : taskStart)
  const phaseText = phaseStart >= 0 ? text.slice(phaseStart + 13,taskStart > phaseStart ? taskStart : text.length) : ''
  const taskText = taskStart >= 0 ? text.slice(taskStart + 24) : ''
  const phases = [...phaseText.matchAll(/Fase\s+(\d{2})\s+-\s+Nome\s*:\s*([^:]+?)(?=\s+Fase\s+\d{2}\s+-\s+(?:Objetivo|Nome)\s*:|$)/g)].map((match,phaseIndex,all) => {
    const blockEnd = all[phaseIndex+1]?.index ?? phaseText.length
    const block = phaseText.slice(match.index,blockEnd)
    return { code: match[1], name: match[2].trim(), fields: fields(block,phaseLabels) }
  })
  const taskMatches = [...taskText.matchAll(/Tarefa\s+(EST-\d{2}-P\d{2}-\d{2}\.\d{2})\s+-\s+Nome\s*:\s*([^:]+?)(?=\s+Código da tarefa\s*:|$)/g)]
  const tasks = taskMatches.map((match,taskIndex) => {
    const block = taskText.slice(match.index,taskMatches[taskIndex+1]?.index ?? taskText.length)
    const taskFields = fields(block,taskLabels)
    const taskPhase = taskFields['Fase à qual pertence']
    if (taskPhase) taskFields['Fase à qual pertence'] = taskPhase.replace(/^\s*(\d{1,2})/,(_,number)=>String(Number(number)).padStart(2,'0'))
    return { code: match[1], name: match[2].trim(), fields: taskFields }
  })
  // A fonte chama a preparação de "Fase 00" no mapa, mas identifica suas tarefas como Fase 01.
  // Normalizamos somente esse caso documentado para manter a navegação fase -> tarefas consistente.
  if (phases[0]?.code === '00' && !phases.some((phase) => phase.code === '01') && tasks.some((task) => (task.fields['Fase à qual pertence'] ?? '').startsWith('01'))) phases[0].code = '01'
  const version = overviewText.match(/Versão do Template\s*:\s*([^:]+?)(?=\s+Objetivo operacional\s*:)/)?.[1]?.trim() ?? '1.0'
  return { code:start.code,name:start.name,sourcePages:[start.pageIndex+1,endPage+1],version,overview:fields(overviewText,overviewLabels),phases,tasks }
})

fs.writeFileSync(jsonOutput,`${JSON.stringify({sourceVersion:'0.1',templates},null,2)}\n`)
const quote = (value) => `'${String(value).replaceAll("'", "''")}'`
const sql = [`-- Templates de execução da vertical Estratégia, extraídos da Base Mestre v0.1.`, `create table if not exists portfolio_product_execution_templates (
  id uuid primary key default gen_random_uuid(), product_id uuid not null references portfolio_products(id) on delete cascade,
  version text not null, status text not null default 'draft' check (status in ('draft','in_review','approved','inactive')),
  source_version text not null, source_pages int[] not null default '{}', content jsonb not null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(product_id,version)
);`, `create index if not exists idx_execution_templates_product on portfolio_product_execution_templates(product_id,status);`]
for (const template of templates) sql.push(`insert into portfolio_product_execution_templates(product_id,version,status,source_version,source_pages,content)
select p.id,${quote(template.version)},'in_review','0.1',array[${template.sourcePages.join(',')}],${quote(JSON.stringify(template))}::jsonb from portfolio_products p where p.code=${quote(template.code)}
on conflict(product_id,version) do update set status=excluded.status,source_version=excluded.source_version,source_pages=excluded.source_pages,content=excluded.content,updated_at=now();`)
fs.writeFileSync(sqlOutput,`${sql.join('\n\n')}\n`)
console.log(JSON.stringify({pages:document.numPages,templates:templates.length,phases:templates.reduce((sum,item)=>sum+item.phases.length,0),tasks:templates.reduce((sum,item)=>sum+item.tasks.length,0),products:templates.map((item)=>({code:item.code,pages:item.sourcePages,phases:item.phases.length,tasks:item.tasks.length}))},null,2))
