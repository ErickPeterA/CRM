import { createFileRoute, Link, redirect } from '@tanstack/react-router'
import { useState } from 'react'
import { ProcessShell } from '../../../components/ProcessShell'
import { ExecutionTemplateView } from '../../../components/ExecutionTemplateView'
import { getPortfolioProduct } from '../../../lib/process-portfolio.functions'
import { verticalTheme } from '../../../lib/vertical-theme'

export const Route = createFileRoute('/processos/servicos/$serviceId_/produtos/$productId')({
  beforeLoad: ({ context }) => { if (!context.user) throw redirect({ to: '/login' }) },
  loader: ({ params }) => getPortfolioProduct({ data: { serviceId: params.serviceId, productId: params.productId } }),
  component: ProductDetail,
})

function ProductDetail() {
  const product = Route.useLoaderData()
  const theme = verticalTheme(product.vertical)
  const [view, setView] = useState<'commercial'|'execution'>('commercial')
  return <ProcessShell
    title={product.name}
    eyebrow={`PRODUTOS · ${product.code}`}
    action={<Link to="/processos/servicos/$serviceId" params={{ serviceId: product.service_id }} className="rounded-[10px] border border-[#cbd5e1] bg-white px-4 py-2.5 text-[10px] font-bold text-[#27466f] no-underline shadow-sm hover:bg-[#f4f7fb]">← Voltar ao Serviço</Link>}
  >
    <div className="mx-auto max-w-[1180px]">
      <div role="tablist" aria-label="Templates do produto" className="mb-5 grid max-w-[560px] grid-cols-2 rounded-2xl border border-[#d5deea] bg-white p-1.5 shadow-[0_8px_24px_#15345b0b]">
        <button role="tab" aria-selected={view==='commercial'} onClick={()=>setView('commercial')} className={`rounded-xl border-0 px-4 py-3 text-left transition ${view==='commercial'?'bg-[#082d5f] text-white shadow-[0_7px_18px_#082d5f2b]':'bg-transparent text-[#62758c] hover:bg-[#f3f6fa]'}`}><strong className="block text-[11px]">Template comercial</strong><small className={`mt-1 block text-[8px] ${view==='commercial'?'text-[#abc0d5]':'text-[#8b98a8]'}`}>O que é apresentado ao cliente</small></button>
        <button role="tab" aria-selected={view==='execution'} onClick={()=>setView('execution')} className={`rounded-xl border-0 px-4 py-3 text-left transition ${view==='execution'?'bg-[#082d5f] text-white shadow-[0_7px_18px_#082d5f2b]':'bg-transparent text-[#62758c] hover:bg-[#f3f6fa]'}`}><strong className="block text-[11px]">Template de execução</strong><small className={`mt-1 block text-[8px] ${view==='execution'?'text-[#abc0d5]':'text-[#8b98a8]'}`}>Como o time interno executa</small></button>
      </div>
      {view==='commercial'?<section className="overflow-hidden rounded-[24px] border border-[#d5deea] bg-[#f7f9fc] shadow-[0_18px_48px_#15345b12]">
        <header style={{ background: `linear-gradient(125deg, ${theme.color} 0%, ${theme.color}e8 58%, #173c68 100%)`, color: theme.foreground }} className="relative overflow-hidden p-[clamp(28px,5vw,54px)]">
          <div className="relative z-[1] max-w-[820px]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-white/95 px-3 py-1.5 text-[10px] font-extrabold tracking-[.7px]" style={{ color: theme.color }}>{product.code}</span>
              <RelationBadge relation={product.relation} />
            </div>
            <p className="mt-7 mb-2 text-[9px] font-extrabold tracking-[1.5px] opacity-70">PRODUTO DO PORTFÓLIO</p>
            <h2 className="m-0 text-[clamp(2rem,4vw,3.4rem)] leading-[1.05] font-bold tracking-[-2px]">{product.name}</h2>
            <p className="mt-5 mb-0 max-w-[760px] text-[14px] leading-7 font-medium opacity-85">{product.description}</p>
          </div>
          <div aria-hidden="true" className="absolute -right-20 -bottom-40 size-[360px] rounded-full border border-white/15 shadow-[0_0_0_65px_#ffffff0a,0_0_0_130px_#ffffff08]" />
        </header>

        <div className="p-[clamp(22px,4vw,42px)]">
          <section className="-mt-[70px] relative z-[2] grid grid-cols-3 gap-4 max-lg:mt-0 max-lg:grid-cols-1">
            <MetaCard icon="◆" label="Serviço" value={`${product.service_code} · ${product.service_name}`} tone="bg-[#edf3fb] text-[#245b91]" />
            <MetaCard icon="↗" label="Venda isolada" value={product.standalone_sale} tone="bg-[#edf8ef] text-[#277044]" />
            <MetaCard icon="⛓" label="Dependência / pré-requisito" value={product.dependency_rule || '—'} tone="bg-[#fff4df] text-[#8a5c12]" />
          </section>

          <div className="mt-7 grid grid-cols-2 gap-5 max-lg:grid-cols-1">
            <ContentSection title="Escopo - o que será feito" subtitle="Atividades previstas para execução" items={product.scope} tone="blue" />
            <ContentSection title="Entregáveis" subtitle="Resultados que serão disponibilizados" items={product.deliverables} tone="gold" />
          </div>

          <section className="mt-5 flex gap-5 rounded-[20px] border border-[#c7dfd0] bg-[#eef8f1] p-6 max-sm:flex-col">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#2f7b4d] text-lg font-bold text-white">✓</span>
            <div><p className="m-0 text-[9px] font-extrabold tracking-[1.1px] text-[#3e7552]">CRITÉRIO DE CONCLUSÃO PROPOSTO</p><p className="mt-2 mb-0 text-[13px] leading-7 font-semibold text-[#294d37]">{product.conclusion_criteria || 'Não informado.'}</p></div>
          </section>

          <section className="mt-5 rounded-[20px] border border-[#d2ddeb] bg-white p-[clamp(22px,3vw,32px)]">
            <div className="flex items-start justify-between gap-5 max-sm:flex-col"><div><p className="m-0 text-[9px] font-extrabold tracking-[1.2px] text-[#3471a8]">ROTEIRO COMERCIAL</p><h3 className="mt-2 mb-0 text-[19px] font-extrabold text-[#10233f]">Perguntas da prospecção / dimensionamento</h3><p className="mt-2 text-[11px] text-[#64758b]">Informações que devem ser levantadas com o cliente.</p></div><span className="rounded-full bg-[#eaf2fb] px-3 py-2 text-[10px] font-bold text-[#2c659a]">{product.prospecting_questions.length} perguntas</span></div>
            <ol className="mt-6 grid grid-cols-2 gap-3 pl-0 max-lg:grid-cols-1">
              {product.prospecting_questions.map((question, index) => <li key={question} className="flex items-start gap-3 rounded-xl border border-[#e1e7ef] bg-[#f8fafd] p-4 text-[12px] leading-6 font-semibold text-[#344965]"><span className="grid size-7 shrink-0 place-items-center rounded-lg bg-[#236ca6] text-[9px] font-extrabold text-white">{String(index + 1).padStart(2, '0')}</span>{question}</li>)}
            </ol>
          </section>
        </div>
      </section>:<ExecutionTemplateView template={product.execution_template}/>} 
    </div>
  </ProcessShell>
}

function ContentSection({ title, subtitle, items, tone }: { title: string; subtitle: string; items: string[]; tone: 'blue' | 'gold' }) {
  const colors = tone === 'blue' ? { card: 'bg-[#edf4fb] border-[#cbdceb]', icon: 'bg-[#236ca6]', bullet: 'bg-[#236ca6]' } : { card: 'bg-[#fff7e8] border-[#ead7ae]', icon: 'bg-[#c58a1d]', bullet: 'bg-[#c58a1d]' }
  return <section className={`rounded-[20px] border p-6 ${colors.card}`}><div className="flex items-center gap-3"><span className={`grid size-10 place-items-center rounded-xl text-base font-bold text-white ${colors.icon}`}>{tone === 'blue' ? '≡' : '◇'}</span><div><h3 className="m-0 text-[15px] font-extrabold text-[#10233f]">{title}</h3><p className="mt-1 mb-0 text-[10px] text-[#66778b]">{subtitle}</p></div></div><ul className="mt-6 grid gap-3 pl-0">{items.map((item) => <li key={item} className="flex gap-3 rounded-xl bg-white/75 px-4 py-3 text-[12px] leading-6 font-semibold text-[#344965]"><span className={`mt-2 size-2 shrink-0 rounded-full ${colors.bullet}`} />{item}</li>)}</ul></section>
}

function MetaCard({ icon, label, value, tone }: { icon: string; label: string; value: string; tone: string }) {
  return <article className="flex min-h-[116px] items-start gap-4 rounded-[18px] border border-[#d9e2ed] bg-white p-5 shadow-[0_10px_24px_#15345b0c]"><span className={`grid size-10 shrink-0 place-items-center rounded-xl text-sm font-extrabold ${tone}`}>{icon}</span><div><span className="block text-[9px] font-extrabold uppercase tracking-[.8px] text-[#687b94]">{label}</span><strong className="mt-2 block text-[11px] leading-5 text-[#1d324f]">{value}</strong></div></article>
}

function RelationBadge({ relation }: { relation: string }) {
  const normalized = relation.toLocaleLowerCase('pt-BR')
  const tone = normalized.includes('obrigatório') || normalized.includes('obrigatorio')
    ? 'bg-[#fde8e7] text-[#b3261e] border-[#f3bbb7]'
    : normalized.includes('condicional')
      ? 'bg-[#fff3d6] text-[#8a5a00] border-[#efd48e]'
      : normalized.includes('independente')
        ? 'bg-[#e6f4ea] text-[#24743a] border-[#b9dfc3]'
        : 'bg-[#e8f0fb] text-[#285f9b] border-[#bdd1eb]'
  return <span className={`rounded-full border px-3 py-1.5 text-[9px] font-extrabold ${tone}`}>{relation}</span>
}
