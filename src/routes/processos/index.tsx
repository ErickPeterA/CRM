import { createFileRoute, Link, redirect } from '@tanstack/react-router'
import { ProcessShell } from '../../components/ProcessShell'
import { listPortfolioServices } from '../../lib/process-portfolio.functions'
import { verticalTheme } from '../../lib/vertical-theme'
import type { PortfolioServiceRecord } from '../../lib/domain.types'

export const Route = createFileRoute('/processos/')({
  beforeLoad: ({ context }) => { if (!context.user) throw redirect({ to: '/login' }) },
  loader: () => listPortfolioServices(),
  component: ProcessesOverview,
})

function ProcessesOverview() {
  const services = Route.useLoaderData()
  const products = services.flatMap((service) => service.products.map((product) => ({ ...product, serviceId: service.id })))
  const verticals = [...new Set(services.map((service) => service.vertical))]
  const withoutExecution = products.filter((product) => !product.has_execution_template).length
  const withoutCriteria = products.filter((product) => !product.conclusion_criteria?.trim()).length
  const incompleteServices = services.filter((service) => !service.description?.trim()).length
  const verticalSummary = verticals.map((vertical) => {
    const groupedServices = services.filter((service) => service.vertical === vertical)
    return { vertical, services: groupedServices.length, products: groupedServices.reduce((total, service) => total + service.products.length, 0) }
  })
  const recent = [...services].sort((a, b) => Date.parse(b.updated_at ?? '') - Date.parse(a.updated_at ?? '')).slice(0, 5)

  return <ProcessShell title="Visão geral" eyebrow="PROCESSOS · CENTRAL DE CONHECIMENTO" action={<Link to="/processos/cadastro" className="rounded-[10px] bg-[#042558] px-4 py-2.5 text-[11px] font-bold text-white no-underline shadow-sm transition hover:bg-[#225344]">＋ Importar documento</Link>}>
    <section className="grid grid-cols-3 gap-3 max-md:grid-cols-1">
      <StatCard label="Serviços cadastrados" value={services.length} note="no Cadastro Mestre" />
      <StatCard label="Produtos cadastrados" value={products.length} note="vinculados aos serviços" />
      <StatCard label="Verticais organizadas" value={verticals.length} note="áreas do portfólio" />
    </section>

    <section className="mt-3 grid grid-cols-[1.4fr_.6fr] gap-3 max-xl:grid-cols-1">
      <Panel title="Portfólio por vertical" subtitle="Distribuição atual dos serviços e produtos" action={<Link to="/processos/servicos" className="text-[10px] font-extrabold text-[#175d9c] no-underline">Ver todos →</Link>}>
        <div className="mt-3 grid gap-2">{verticalSummary.map((item) => <VerticalRow key={item.vertical} {...item} />)}</div>
      </Panel>
      <Panel title="Acessos rápidos" subtitle="Principais ações do módulo">
        <div className="mt-3 grid gap-2">
          <QuickLink to="/processos/servicos" title="Ver todos os serviços" description="Consultar o Cadastro Mestre" />
          <QuickLink to="/processos/templates-comerciais" title="Ver templates comerciais" description="Consultar materiais apresentados ao cliente" />
          <QuickLink to="/processos/templates-execucao" title="Ver templates de execução" description="Consultar processos operacionais internos" />
          <QuickLink to="/processos/cadastro" title="Importar documento" description="Cadastrar serviços a partir de PDF" />
        </div>
      </Panel>
    </section>

    <section className="mt-3 grid grid-cols-[.72fr_1.28fr] gap-3 max-xl:grid-cols-1">
      <Panel title="Atenção necessária" subtitle="Pontos que ainda precisam ser completados">
        <div className="mt-3 grid gap-2">
          <AttentionItem value={withoutExecution} label="produtos sem template de execução" tone="blue" />
          <AttentionItem value={withoutCriteria} label="produtos sem critério de conclusão" tone="gold" />
          <AttentionItem value={incompleteServices} label="serviços sem descrição completa" tone="rose" />
        </div>
      </Panel>
      <Panel title="Atualizados recentemente" subtitle="Últimos serviços alterados" action={<Link to="/processos/servicos" className="text-[10px] font-extrabold text-[#175d9c] no-underline">Abrir biblioteca →</Link>}>
        <div className="mt-3 divide-y divide-[#e8edf3]">{recent.map((service) => <RecentService key={service.id} service={service} />)}</div>
      </Panel>
    </section>
  </ProcessShell>
}

function StatCard({ label, value, note }: { label: string; value: number; note: string }) { return <article className="rounded-2xl border border-[#cfd9e5] bg-white px-5 py-4 shadow-[0_5px_18px_rgba(4,37,88,.04)]"><p className="text-[10px] font-bold text-[#61748b]">{label}</p><div className="mt-2 flex items-end justify-between gap-3"><strong className="text-[28px] leading-none font-extrabold tracking-[-1.2px] text-[#0b376a]">{String(value).padStart(2, '0')}</strong><small className="pb-0.5 text-[9px] text-[#8794a5]">{note}</small></div></article> }
function Panel({ title, subtitle, action, children }: { title: string; subtitle: string; action?: React.ReactNode; children: React.ReactNode }) { return <article className="rounded-2xl border border-[#cfd9e5] bg-white p-5 shadow-[0_5px_18px_rgba(4,37,88,.04)]"><header className="flex items-start justify-between gap-4"><div><h2 className="text-[16px] font-extrabold text-[#102f58]">{title}</h2><p className="mt-1 text-[9px] font-medium text-[#78879a]">{subtitle}</p></div>{action}</header>{children}</article> }
function VerticalRow({ vertical, services, products }: { vertical: string; services: number; products: number }) { const theme = verticalTheme(vertical); return <Link to="/processos/servicos" className="group grid grid-cols-[5px_1fr_auto] items-center gap-3 overflow-hidden rounded-xl border border-[#e0e6ee] bg-[#fafbfd] pr-4 text-[#243b58] no-underline transition hover:border-[#b7c7d8] hover:bg-white"><span style={{ backgroundColor: theme.color }} className="h-full min-h-14" /><div className="py-3"><strong className="text-[12px] font-extrabold">{theme.name}</strong><p className="mt-1 text-[9px] text-[#7b899b]">{services} serviços · {products} produtos</p></div><span className="text-[#66809d] transition group-hover:translate-x-1">→</span></Link> }
function QuickLink({ to, title, description }: { to: '/processos/servicos' | '/processos/cadastro' | '/processos/templates-comerciais' | '/processos/templates-execucao'; title: string; description: string }) { return <Link to={to} className="group flex items-center justify-between gap-3 rounded-xl border border-[#dce4ed] bg-[#f8fafd] px-4 py-3 text-[#203b5d] no-underline transition hover:border-[#aebfd2] hover:bg-white"><div><strong className="text-[11px] font-extrabold">{title}</strong><p className="mt-1 text-[8px] text-[#7d8b9c]">{description}</p></div><span className="text-[#66809d] transition group-hover:translate-x-1">→</span></Link> }
function AttentionItem({ value, label, tone }: { value: number; label: string; tone: 'blue' | 'gold' | 'rose' }) { const colors = { blue: 'bg-[#e5eef8] text-[#245b91]', gold: 'bg-[#f7edda] text-[#8a631e]', rose: 'bg-[#f9e7eb] text-[#9d4054]' }[tone]; return <Link to="/processos/servicos" className="flex items-center gap-3 rounded-xl border border-[#e0e6ee] bg-[#fafbfd] p-3 text-[#41556e] no-underline transition hover:bg-white"><strong className={`grid size-9 shrink-0 place-items-center rounded-lg text-[13px] font-extrabold ${colors}`}>{value}</strong><span className="text-[10px] font-bold leading-4">{label}</span></Link> }
function RecentService({ service }: { service: PortfolioServiceRecord }) { return <Link to="/processos/servicos/$serviceId" params={{ serviceId: service.id }} className="group grid grid-cols-[auto_1fr_auto] items-center gap-3 py-3 text-[#243b58] no-underline"><span className="rounded-lg bg-[#e8eef6] px-2.5 py-1.5 text-[9px] font-extrabold text-[#315b84]">{service.code}</span><div><strong className="text-[11px] font-extrabold group-hover:text-[#175d9c]">{service.name}</strong><p className="mt-1 text-[8px] text-[#8290a1]">{service.vertical} · {service.products.length} produtos{service.updated_at ? ` · ${formatDate(service.updated_at)}` : ''}</p></div><span className="text-[#7d8da0] transition group-hover:translate-x-1">→</span></Link> }
function formatDate(value: string) { return new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short' }).format(new Date(value)) }
