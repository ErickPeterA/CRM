import { Link, useNavigate } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { useState } from 'react'
import type { JourneyInstanceRecord, PortfolioServiceRecord } from '../lib/domain.types'
import { journeyAttentionPoints, resolveJourneyService, type JourneyAttentionPoint } from '../lib/journey-insights'
import { createJourneyResultUrl, createJourneySsoCode } from '../lib/journey-sso.functions'
import { verticalTheme } from '../lib/vertical-theme'
import { JourneyTimeline } from './JourneyTimeline'

const labels:Record<JourneyInstanceRecord['status'],string>={generated:'Link gerado',shared:'Compartilhada',started:'Iniciada',identified:'Identificada',in_progress:'Em andamento',completed:'Concluída',revoked:'Revogada',expired:'Expirada',failed:'Falha'}

export function JourneyCardInfo({journey,services=[]}:{journey:JourneyInstanceRecord;services?:PortfolioServiceRecord[]}){
  const progress=journey.status==='completed'?100:journey.progress
  const points=journeyAttentionPoints(journey.diagnostic_summary)
  const first=points[0]
  const service=first?resolveJourneyService(first,services):null
  const theme=attentionTheme(first,service)
  return <div style={first ? { borderLeftColor: theme.color } : undefined} className="mt-3 rounded-lg border border-l-4 border-[#d9e0ea] bg-[#f8faff] p-2.5 text-[8px] text-[#355a88]"><div className="flex items-center justify-between gap-2"><strong className="text-[#244a7c]">Jornada do Empreendedor</strong><span>{labels[journey.status]}</span></div>{first?<div className="mt-2"><span className="font-bold uppercase tracking-[.7px] text-[#758399]">Ponto de atenção</span><p className="mt-1 line-clamp-2 text-[9px] leading-4 font-semibold text-[#172033]">{first.need}</p>{(service||first.serviceName)&&<p style={{color:theme.color}} className="mt-1 truncate font-bold">{service?.name||first.serviceName}</p>}{points.length>1&&<span className="mt-1 block text-[#758399]">+ {points.length-1} ponto(s) relevante(s)</span>}</div>:progress!==null&&progress!==undefined?<><div className="mt-2 flex justify-between"><span>Jornada {progress}%</span><span>{expiry(journey.expires_at)}</span></div><div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#d8e0ea]"><i className="block h-full bg-[#00a78b]" style={{width:`${progress}%`}}/></div></>:<p className="mt-2">{journey.status==='generated'?'Ainda não iniciada':expiry(journey.expires_at)}</p>}</div>
}

export function JourneyAttentionSummary({journey,services}:{journey:JourneyInstanceRecord;services:PortfolioServiceRecord[]}){
  const points=journeyAttentionPoints(journey.diagnostic_summary)
  if(!points.length)return <div className="rounded-xl border border-dashed border-[#cbd6e4] bg-[#f8faff] px-4 py-7 text-center text-[9px] leading-5 text-[#8491a4]">A Jornada ainda não enviou pontos de atenção estruturados.</div>
  return <div><div className="mb-4 flex items-end justify-between gap-4"><div><p className="text-[8px] font-extrabold tracking-[1.2px] text-[#758399]">PRIORIDADE COMERCIAL</p><h4 className="mt-1 text-sm text-[#042558]">Pontos que merecem maior atenção</h4></div><span className="text-[8px] text-[#8491a4]">{points.length} necessidade(s) identificada(s)</span></div><div className="grid gap-3 lg:grid-cols-2">{points.map((point,index)=><AttentionCard key={`${point.serviceCode}-${point.need}-${index}`} point={point} index={index} services={services}/>)}</div></div>
}

function AttentionCard({point,index,services}:{point:JourneyAttentionPoint;index:number;services:PortfolioServiceRecord[]}){
  const service=resolveJourneyService(point,services),theme=attentionTheme(point,service)
  return <article style={{borderTopColor:theme.color}} className="rounded-xl border border-t-4 border-[#dfe4ec] bg-white p-4 shadow-[0_8px_24px_rgba(4,37,88,.05)]"><div className="flex items-center gap-2"><span style={{backgroundColor:theme.soft,color:theme.color}} className="grid size-7 place-items-center rounded-full text-[10px] font-extrabold">{index+1}</span><span className="text-[8px] font-bold uppercase tracking-[1px] text-[#758399]">Necessidade identificada</span></div><h5 className="mt-4 text-[13px] leading-5 text-[#172033]">{point.need}</h5>{point.perception&&<div className="mt-4"><span className="text-[8px] font-bold uppercase tracking-[.8px] text-[#758399]">O que percebemos</span><p className="mt-1 text-[10px] leading-5 text-[#52657e]">{point.perception}</p></div>}<div className="mt-4"><span className="text-[8px] font-bold uppercase tracking-[.8px] text-[#758399]">Solução VG relacionada</span>{service?<Link to="/processos/servicos/$serviceId" params={{serviceId:service.id}} style={{color:theme.color}} className="mt-1 block text-[11px] font-extrabold no-underline hover:underline">{service.name} · {service.code} →</Link>:<p style={{color:theme.color}} className="mt-1 text-[11px] font-extrabold">{point.serviceName||point.serviceCode||'A definir com o portfólio'}</p>}</div></article>
}

function attentionTheme(point:JourneyAttentionPoint|undefined,service:PortfolioServiceRecord|null){
  if(service)return verticalTheme(service.vertical)
  const code=point?.serviceCode.toUpperCase()??''
  if(code.startsWith('PES')||point?.dimension==='PEOPLE')return verticalTheme('Gestão de Pessoas')
  if(code.startsWith('EST')||point?.dimension==='STRATEGY')return verticalTheme('Estratégia')
  if(code.startsWith('FIN')||point?.dimension==='FINANCE')return verticalTheme('Financeiro')
  return verticalTheme('Processos')
}

export function JourneyDetails({journey,opportunityId}:{journey:JourneyInstanceRecord;opportunityId:string}){
  return <section className="rounded-[20px] border border-[#dce2ec] bg-white p-4 sm:p-6"><div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-[10px] font-bold tracking-[1.3px] text-[#657086]">JORNADA DO EMPREENDEDOR</p><h3 className="mt-2 text-lg font-bold text-[#202c51]">{labels[journey.status]}</h3>{journey.progress!==null&&<p className="mt-1 text-sm text-[#697086]">Progresso: <strong>{journey.status==='completed'?100:journey.progress}%</strong></p>}</div><JourneyExternalButton journey={journey} opportunityId={opportunityId}/></div><JourneyTimeline journey={journey}/></section>
}

function JourneyExternalButton({journey,opportunityId}:{journey:JourneyInstanceRecord;opportunityId:string}){const openJourney=useServerFn(createJourneySsoCode);const openResult=useServerFn(createJourneyResultUrl);const navigate=useNavigate();const[loading,setLoading]=useState(false);const[error,setError]=useState(false);async function open(){if(loading)return;const target=window.open('about:blank','_blank');setLoading(true);setError(false);try{const url=journey.status==='completed'&&journey.result_reference?await openResult({data:{opportunityId}}):await openJourney();if(target){target.opener=null;target.location.replace(url)}else window.location.assign(url)}catch(cause){target?.close();if(cause instanceof Error&&cause.message.includes('AUTHENTICATION_REQUIRED')){await navigate({to:'/login'});return}setError(true)}finally{setLoading(false)}}return <div className="text-right"><button type="button" onClick={open} disabled={loading} className="cursor-pointer rounded-xl border-0 bg-[#202c51] px-4 py-3 text-xs font-bold text-white disabled:cursor-wait disabled:opacity-60">{loading?'Abrindo…':'Abrir Jornada completa ↗'}</button>{error&&<p role="alert" className="mt-2 text-xs text-[#a04435]">Não foi possível abrir a Jornada.</p>}</div>}
function expiry(value:string|null){if(!value)return'Sem expiração';const ms=new Date(value).getTime()-Date.now();if(ms<=0)return'Expirada';const h=Math.ceil(ms/3600000),d=Math.floor(h/24);return d?`Expira em ${d}d ${h%24}h`:`Expira em ${h}h`}
