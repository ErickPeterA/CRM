import { createFileRoute, Link, redirect } from '@tanstack/react-router'
import { useState } from 'react'
import { ProcessShell } from '../../../components/ProcessShell'
import { ExecutionTemplateView } from '../../../components/ExecutionTemplateView'
import { PortfolioTemplateManager } from '../../../components/PortfolioTemplateManager'
import { getPortfolioProduct } from '../../../lib/process-portfolio.functions'

export const Route = createFileRoute('/processos/servicos/$serviceId_/produtos/$productId')({
  beforeLoad: ({ context }) => { if (!context.user) throw redirect({ to: '/login' }) },
  validateSearch: (search: Record<string, unknown>) => ({ view: search.view === 'execution' ? 'execution' as const : 'commercial' as const }),
  loader: ({ params }) => getPortfolioProduct({ data: { serviceId: params.serviceId, productId: params.productId } }),
  component: ProductDetail,
})

function ProductDetail() {
  const product = Route.useLoaderData()
  const search = Route.useSearch()
  const [view, setView] = useState<'commercial'|'execution'>(search.view)
  return <ProcessShell
    title={product.name}
    eyebrow={`PRODUTOS · ${product.code}`}
    action={<Link to="/processos/servicos/$serviceId" params={{ serviceId: product.service_id }} className="rounded-[10px] border border-[#cbd5e1] bg-white px-4 py-2.5 text-[10px] font-bold text-[#27466f] no-underline shadow-sm hover:bg-[#f4f7fb]">← Voltar ao Serviço</Link>}
  >
    <div className="mx-auto max-w-[1240px]">
      <section className="overflow-hidden rounded-[20px] border border-[#d5deea] bg-[#f7f9fc] shadow-[0_12px_34px_rgba(21,52,91,.08)]">
        <header style={{ background: `linear-gradient(125deg, #0a356b 0%, #123f78 62%, #1d4c80 100%)`, color: '#fff' }} className="relative overflow-hidden px-[clamp(24px,4vw,42px)] py-[clamp(24px,3.5vw,38px)]">
          <div className="relative z-[1] max-w-[820px]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-white/95 px-2.5 py-1 text-[9px] font-extrabold tracking-[.6px] text-[#0a356b]">{product.code}</span>
              <RelationBadge relation={product.relation} />
            </div>
            <p className="mt-5 mb-1.5 text-[8px] font-extrabold tracking-[1.35px] text-[#a9c1dc]">PRODUTO DO PORTFÓLIO</p>
            <h2 className="m-0 text-[clamp(1.65rem,3vw,2.45rem)] leading-[1.08] font-bold tracking-[-1.3px]">{product.name}</h2>
            <p className="mt-3 mb-0 max-w-[760px] text-[12px] leading-6 text-[#ccdaea]">{product.description}</p>
            <TemplateTabs view={view} setView={setView} />
          </div>
          <div aria-hidden="true" className="absolute -right-16 -bottom-44 size-[320px] rounded-full border border-white/10 shadow-[0_0_0_54px_#ffffff08,0_0_0_108px_#ffffff05]" />
        </header>

        {view === 'commercial' ? <div className="p-[clamp(18px,3vw,30px)]">
          <PortfolioTemplateManager product={product} kind="commercial" />
          <section className="grid grid-cols-3 gap-3 max-lg:grid-cols-1">
            <MetaCard label="Serviço" value={`${product.service_code} · ${product.service_name}`} />
            <MetaCard label="Venda isolada" value={product.standalone_sale} />
            <MetaCard label="Dependência / pré-requisito" value={product.dependency_rule || '—'} />
          </section>

          <div className="mt-4 grid grid-cols-2 gap-4 max-lg:grid-cols-1">
            <ContentSection title="Escopo - o que será feito" subtitle="Atividades previstas para execução" items={product.scope} tone="blue" />
            <ContentSection title="Entregáveis" subtitle="Resultados que serão disponibilizados" items={product.deliverables} tone="gold" />
          </div>

          <section className="mt-4 flex gap-3 rounded-2xl border border-[#d6e1eb] bg-white p-4 max-sm:flex-col">
            <span className="mt-1 size-2.5 shrink-0 rounded-full bg-[#4b779f]" />
            <div><p className="m-0 text-[8px] font-extrabold tracking-[1px] text-[#5f7892]">CRITÉRIO DE CONCLUSÃO PROPOSTO</p><p className="mt-1.5 mb-0 text-[11px] leading-5 font-semibold text-[#344b64]">{product.conclusion_criteria || 'Não informado.'}</p></div>
          </section>

          <section className="mt-4 rounded-2xl border border-[#d6e0eb] bg-white p-[clamp(18px,2.5vw,24px)]">
            <div className="flex items-start justify-between gap-5 max-sm:flex-col"><div><p className="m-0 text-[8px] font-extrabold tracking-[1.1px] text-[#52779d]">ROTEIRO COMERCIAL</p><h3 className="mt-1.5 mb-0 text-[16px] font-extrabold text-[#10233f]">Perguntas da prospecção / dimensionamento</h3><p className="mt-1.5 text-[10px] text-[#64758b]">Informações que devem ser levantadas com o cliente.</p></div><span className="rounded-full bg-[#edf3f9] px-3 py-1.5 text-[9px] font-bold text-[#496b8e]">{product.prospecting_questions.length} perguntas</span></div>
            <ol className="mt-4 grid grid-cols-2 gap-2.5 pl-0 max-lg:grid-cols-1">
              {product.prospecting_questions.map((question, index) => <li key={question} className="flex items-start gap-2.5 rounded-[10px] border border-[#e1e7ef] bg-[#fafbfd] p-3 text-[10px] leading-5 font-semibold text-[#40546c]"><span className="grid size-6 shrink-0 place-items-center rounded-md bg-[#e5edf6] text-[8px] font-extrabold text-[#43698e]">{String(index + 1).padStart(2, '0')}</span>{question}</li>)}
            </ol>
          </section>
        </div> : <div className="p-[clamp(18px,3vw,30px)]"><PortfolioTemplateManager product={product} kind="execution" /><ExecutionTemplateView template={product.execution_template}/></div>}
      </section>
    </div>
  </ProcessShell>
}

function TemplateTabs({ view, setView }: { view: 'commercial' | 'execution'; setView: (view: 'commercial' | 'execution') => void }) {
  return <div role="tablist" aria-label="Templates do produto" className="mt-6 grid max-w-[560px] grid-cols-2 rounded-xl border border-white/15 bg-white/10 p-1 backdrop-blur-sm">
    <button role="tab" aria-selected={view === 'commercial'} onClick={() => setView('commercial')} className={`rounded-[9px] border-0 px-4 py-2.5 text-left transition ${view === 'commercial' ? 'bg-white text-[#0a356b] shadow-sm' : 'bg-transparent text-[#d6e4f2] hover:bg-white/10'}`}><strong className="block text-[10px]">Template comercial</strong><small className={`mt-0.5 block text-[7px] ${view === 'commercial' ? 'text-[#71869d]' : 'text-[#9fb6cd]'}`}>O que é apresentado ao cliente</small></button>
    <button role="tab" aria-selected={view === 'execution'} onClick={() => setView('execution')} className={`rounded-[9px] border-0 px-4 py-2.5 text-left transition ${view === 'execution' ? 'bg-white text-[#0a356b] shadow-sm' : 'bg-transparent text-[#d6e4f2] hover:bg-white/10'}`}><strong className="block text-[10px]">Template de execução</strong><small className={`mt-0.5 block text-[7px] ${view === 'execution' ? 'text-[#71869d]' : 'text-[#9fb6cd]'}`}>Como o time interno executa</small></button>
  </div>
}

function ContentSection({ title, subtitle, items, tone }: { title: string; subtitle: string; items: string[]; tone: 'blue' | 'gold' }) {
  const accent = tone === 'blue' ? 'border-l-[#4979a8]' : 'border-l-[#9a8250]'
  const bullet = tone === 'blue' ? 'bg-[#4979a8]' : 'bg-[#9a8250]'
  return <section className={`rounded-2xl border border-l-[3px] border-[#d8e1eb] bg-white p-5 ${accent}`}><div><h3 className="m-0 text-[13px] font-extrabold text-[#10233f]">{title}</h3><p className="mt-1 mb-0 text-[9px] text-[#6c7b8e]">{subtitle}</p></div><ul className="mt-4 grid gap-2 pl-0">{items.map((item) => <li key={item} className="flex gap-2.5 rounded-lg bg-[#f7f9fc] px-3 py-2.5 text-[10px] leading-5 font-semibold text-[#40546c]"><span className={`mt-2 size-1.5 shrink-0 rounded-full ${bullet}`} />{item}</li>)}</ul></section>
}

function MetaCard({ label, value }: { label: string; value: string }) {
  return <article className="min-h-[78px] rounded-xl border border-[#d9e2ed] bg-white px-4 py-3.5 shadow-[0_4px_14px_rgba(21,52,91,.04)]"><span className="block text-[8px] font-extrabold uppercase tracking-[.75px] text-[#75869a]">{label}</span><strong className="mt-1.5 block text-[10px] leading-5 text-[#263d58]">{value}</strong></article>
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
  return <span className={`rounded-full border px-2.5 py-1 text-[8px] font-extrabold ${tone}`}>{relation}</span>
}
