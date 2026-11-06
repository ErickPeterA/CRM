import type { JourneyInstanceRecord, JourneyTimelineEvent } from '../lib/domain.types'
import { timelineMilestones } from '../lib/journey-timeline'

type MilestoneType=JourneyTimelineEvent['event_type']
const labels:Record<MilestoneType,string>={
  'journey.created':'Jornada gerada',
  'journey.shared':'Jornada compartilhada',
  'journey.started':'Jornada iniciada',
  'journey.identified':'Identificação recebida',
  'journey.completed':'Jornada concluída',
  'journey.revoked':'Jornada revogada',
  'journey.expired':'Jornada expirada',
}

export function JourneyTimeline({journey}:{journey:JourneyInstanceRecord}){
  const milestones=timelineMilestones(journey)
  const showProgress=journey.status==='in_progress'&&journey.progress!==null
  if(!milestones.length&&!showProgress)return null

  return <section className="mt-5 border-t border-[#dfe3eb] pt-5">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-[10px] font-bold tracking-[1.2px] text-[#697086]">ACOMPANHAMENTO</p><h4 className="mt-1 text-base font-bold text-[#202c51]">Histórico da Jornada</h4></div>{showProgress&&<span className="rounded-full border border-[#d8deea] bg-[#f7f8fb] px-3 py-2 text-xs font-bold text-[#202c51]">Jornada em andamento — {journey.progress}%</span>}</div>
    {!!milestones.length&&<div className="mt-5 overflow-x-auto pb-2"><ol className="flex min-w-max list-none p-0">{milestones.map((item,index)=><li key={item.type} className="relative w-44 shrink-0 pr-5 last:pr-0"><div className="flex items-center"><span className="relative z-10 grid size-6 shrink-0 place-items-center rounded-full border-2 border-[#202c51] bg-white"><i className="size-2 rounded-full bg-[#00a78b]"/></span>{index<milestones.length-1&&<span aria-hidden="true" className="h-0.5 flex-1 bg-[#d8deea]"/>}</div><div className="mt-3 pr-3"><strong className="block text-xs text-[#202c51]">{labels[item.type]}</strong><time dateTime={item.occurredAt} className="mt-1 block text-xs text-[#7d8494]">{formatDate(item.occurredAt)}</time></div></li>)}</ol></div>}
  </section>
}

function formatDate(value:string){return new Intl.DateTimeFormat('pt-BR',{dateStyle:'short',timeStyle:'short'}).format(new Date(value)).replace(',',' às')}
