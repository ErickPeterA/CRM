import { createFileRoute, redirect, useRouter } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { useMemo, useState } from 'react'
import { AreaBadge } from '../components/AreaBadge'
import { CrmShell } from '../components/CrmShell'
import { listArchivedOpportunities, restoreOpportunity } from '../lib/commercial.functions'
import { activePipelineStage, activePipelineStages, type OpportunityRecord } from '../lib/domain.types'

export const Route=createFileRoute('/crm_/arquivados')({
  beforeLoad:({context})=>{if(!context.user)throw redirect({to:'/login'})},
  loader:()=>listArchivedOpportunities(),
  component:ArchivedOpportunities,
})

function ArchivedOpportunities(){
  const opportunities=Route.useLoaderData();const restore=useServerFn(restoreOpportunity);const router=useRouter()
  const[search,setSearch]=useState('');const[busy,setBusy]=useState<string|null>(null);const[error,setError]=useState('')
  const visible=useMemo(()=>{const term=search.trim().toLocaleLowerCase('pt-BR');return opportunities.filter(item=>!term||[item.company,item.contact,item.owner_name,item.archive_reason??''].some(value=>value.toLocaleLowerCase('pt-BR').includes(term)))},[opportunities,search])
  async function unarchive(item:OpportunityRecord){if(!confirm(`Desarquivar a oportunidade de ${item.company}? Ela voltará para a etapa ${stageLabel(item)}.`))return;setBusy(item.id);setError('');try{await restore({data:{id:item.id}});await router.invalidate()}catch{setError('Não foi possível desarquivar a oportunidade. Tente novamente.')}finally{setBusy(null)}}
  return <CrmShell title="Oportunidades arquivadas" eyebrow="CRM · ARQUIVO" action={<div className="rounded-full bg-[#e8eee9] px-3 py-2 text-xs font-bold text-[#50675d]">{opportunities.length} arquivada(s)</div>}>
    <section className="mb-6 rounded-2xl border border-[#dfe5e1] bg-white p-5"><label className="block text-xs font-bold uppercase tracking-[1px] text-[#74827b]">Buscar no arquivo<input type="search" value={search} onChange={event=>setSearch(event.target.value)} placeholder="Empresa, contato, responsável ou justificativa…" className="mt-2 block h-11 w-full rounded-xl border border-[#d9e1dc] bg-[#fafbf9] px-4 text-sm normal-case tracking-normal outline-none focus:border-[#6f9b87]"/></label></section>
    {error&&<p role="alert" className="mb-5 rounded-xl bg-[#fff0ed] px-4 py-3 text-xs text-[#a04435]">{error}</p>}
    {visible.length?<div className="grid gap-4 lg:grid-cols-2">{visible.map(item=><article key={item.id} className="rounded-2xl border border-[#dfe5e1] bg-white p-5 shadow-[0_8px_28px_rgba(25,57,47,.04)]"><div className="flex flex-wrap items-start justify-between gap-3"><div><AreaBadge area={item.area}/><h2 className="mt-3 text-lg font-bold text-[#1d4035]">{item.company}</h2><p className="mt-1 text-sm text-[#7b8982]">{item.contact} · {stageLabel(item)}</p></div><button disabled={busy===item.id} onClick={()=>unarchive(item)} className="cursor-pointer rounded-xl border border-[#9db9aa] bg-[#eef5f1] px-4 py-2.5 text-xs font-bold text-[#315f4e] disabled:cursor-wait disabled:opacity-50">{busy===item.id?'Restaurando…':'Desarquivar'}</button></div><div className="mt-5 rounded-xl border border-[#eee2df] bg-[#fff8f6] p-4"><p className="text-xs font-bold uppercase tracking-[1.1px] text-[#9b655a]">Justificativa</p><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[#644f4a]">{item.archive_reason}</p></div><div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 border-t border-[#edf0ee] pt-4 text-xs leading-5 text-[#7d8983]"><span>Arquivado em <strong className="text-[#53655d]">{formatDate(item.archived_at)}</strong></span><span>Por <strong className="text-[#53655d]">{item.archived_by_name??'Usuário não identificado'}</strong></span><span>Responsável: <strong className="text-[#53655d]">{item.owner_name}</strong></span></div></article>)}</div>:<section className="rounded-2xl border border-dashed border-[#cdd7d1] bg-white px-6 py-16 text-center"><h2 className="text-lg font-bold text-[#294a3e]">Nenhuma oportunidade arquivada</h2><p className="mt-2 text-sm text-[#819087]">{search?'Nenhum resultado corresponde à busca.':'Os cards arquivados aparecerão aqui com sua justificativa.'}</p></section>}
  </CrmShell>
}

function stageLabel(item:OpportunityRecord){const stage=activePipelineStage(item.stage);return activePipelineStages.find(value=>value.id===stage)?.name??stage}
function formatDate(value:string|null|undefined){return value?new Intl.DateTimeFormat('pt-BR',{dateStyle:'short',timeStyle:'short'}).format(new Date(value)):'Data não informada'}
