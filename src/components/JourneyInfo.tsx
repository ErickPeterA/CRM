import { useNavigate } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { useState } from 'react'
import type { JourneyInstanceRecord } from '../lib/domain.types'
import { createJourneyResultUrl, createJourneySsoCode } from '../lib/journey-sso.functions'
import { JourneyTimeline } from './JourneyTimeline'

const labels:Record<JourneyInstanceRecord['status'],string>={generated:'Link gerado',shared:'Compartilhada',started:'Iniciada',identified:'Identificada',in_progress:'Em andamento',completed:'Concluída',revoked:'Revogada',expired:'Expirada',failed:'Falha'}

export function JourneyCardInfo({journey}:{journey:JourneyInstanceRecord}){
  const progress=journey.status==='completed'?100:journey.progress
  return <div className="mt-3 rounded-lg border border-[#d9e6df] bg-[#f4faf6] p-2.5 text-[8px] text-[#355a88]"><div className="flex items-center justify-between gap-2"><strong className="text-[#244a7c]">Jornada do Empreendedor</strong><span>{labels[journey.status]}</span></div>{progress!==null&&progress!==undefined?<><div className="mt-2 flex justify-between"><span>Jornada {progress}%</span><span>{expiry(journey.expires_at)}</span></div><div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#d8e8df]"><i className="block h-full bg-[#00a78b]" style={{width:`${progress}%`}}/></div></>:<p className="mt-2">{journey.status==='generated'?'Ainda não iniciada':expiry(journey.expires_at)}</p>}</div>
}

export function JourneyDetails({journey,opportunityId}:{journey:JourneyInstanceRecord;opportunityId:string}){
  return <section className="rounded-[20px] border border-[#dce2ec] bg-white p-4 sm:p-6"><div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-[10px] font-bold tracking-[1.3px] text-[#657086]">JORNADA DO EMPREENDEDOR</p><h3 className="mt-2 text-lg font-bold text-[#202c51]">{labels[journey.status]}</h3>{journey.progress!==null&&<p className="mt-1 text-sm text-[#697086]">Progresso: <strong>{journey.status==='completed'?100:journey.progress}%</strong></p>}</div><JourneyExternalButton journey={journey} opportunityId={opportunityId}/></div><JourneyTimeline journey={journey}/></section>
}

function JourneyExternalButton({journey,opportunityId}:{journey:JourneyInstanceRecord;opportunityId:string}){const openJourney=useServerFn(createJourneySsoCode);const openResult=useServerFn(createJourneyResultUrl);const navigate=useNavigate();const[loading,setLoading]=useState(false);const[error,setError]=useState(false);async function open(){if(loading)return;const target=window.open('about:blank','_blank');setLoading(true);setError(false);try{const url=journey.status==='completed'&&journey.result_reference?await openResult({data:{opportunityId}}):await openJourney();if(target){target.opener=null;target.location.replace(url)}else window.location.assign(url)}catch(cause){target?.close();if(cause instanceof Error&&cause.message.includes('AUTHENTICATION_REQUIRED')){await navigate({to:'/login'});return}setError(true)}finally{setLoading(false)}}return <div className="text-right"><button type="button" onClick={open} disabled={loading} className="cursor-pointer rounded-xl border-0 bg-[#202c51] px-4 py-3 text-xs font-bold text-white disabled:cursor-wait disabled:opacity-60">{loading?'Abrindo…':'Abrir Jornada completa ↗'}</button>{error&&<p role="alert" className="mt-2 text-xs text-[#a04435]">Não foi possível abrir a Jornada.</p>}</div>}
function expiry(value:string|null){if(!value)return'Sem expiração';const ms=new Date(value).getTime()-Date.now();if(ms<=0)return'Expirada';const h=Math.ceil(ms/3600000),d=Math.floor(h/24);return d?`Expira em ${d}d ${h%24}h`:`Expira em ${h}h`}
