import { createFileRoute, redirect } from '@tanstack/react-router'
import { useMemo, useState } from 'react'
import { CrmShell } from '../../components/CrmShell'
import type { PortfolioServiceRecord } from '../../lib/domain.types'
import { listPortfolioServices } from '../../lib/process-portfolio.functions'
import { verticalTheme } from '../../lib/vertical-theme'

export const Route = createFileRoute('/produtos/')({
  beforeLoad: ({ context }) => { if (!context.user) throw redirect({ to: '/login' }) },
  loader: () => listPortfolioServices(),
  component: PortfolioPage,
})

function PortfolioPage() {
  const services = Route.useLoaderData()
  const [vertical, setVertical] = useState('Todas')
  const [search, setSearch] = useState('')
  const [openServiceId, setOpenServiceId] = useState<string | null>(null)
  const verticals = useMemo(() => ['Todas', ...new Set(services.map((service) => service.vertical))], [services])
  const filtered = useMemo(() => {
    const term = search.trim().toLocaleLowerCase('pt-BR')
    return services.filter((service) => {
      const matchesVertical = vertical === 'Todas' || service.vertical === vertical
      const searchable = [service.code, service.name, service.description, service.vertical, ...service.products.flatMap((product) => [product.code, product.name])]
      return matchesVertical && (!term || searchable.some((value) => value.toLocaleLowerCase('pt-BR').includes(term)))
    })
  }, [services, search, vertical])
  const productCount = services.reduce((total, service) => total + service.products.length, 0)

  return <CrmShell title="Portfólio" eyebrow="CRM · SERVIÇOS E PRODUTOS">
    <section className="mb-7 flex items-end justify-between gap-6 max-lg:flex-col max-lg:items-start">
      <div className="max-w-2xl"><p className="text-[9px] font-extrabold tracking-[1.4px] text-[#71859f]">VISÃO COMERCIAL DO CADASTRO MESTRE</p><h2 className="mt-2 text-2xl font-bold tracking-[-.8px] text-[#062a63]">O mesmo portfólio cadastrado em Processos.</h2><p className="mt-2 text-xs leading-6 text-[#707d77]">Esta área é somente para consulta. Inclusões e alterações de Serviços e Produtos são realizadas exclusivamente no módulo Processos.</p></div>
      <div className="flex gap-3"><Summary value={services.length} label="Serviços" /><Summary value={productCount} label="Produtos" /></div>
    </section>

    <section className="mb-6 rounded-2xl border border-[#dfe4ec] bg-white p-4">
      <div className="relative"><svg viewBox="0 0 24 24" className="absolute top-1/2 left-4 size-4 -translate-y-1/2 fill-none stroke-[#6c7b91] stroke-2"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar Serviço ou Produto por nome ou código…" className="h-12 w-full rounded-xl border border-[#dce2ea] bg-[#fafbfe] pr-4 pl-11 text-xs outline-none placeholder:text-[#96a0b0] focus:border-[#507caf]" /></div>
      <nav aria-label="Filtrar portfólio por vertical" className="mt-3 flex flex-wrap gap-2">{verticals.map((item) => { const theme = item === 'Todas' ? null : verticalTheme(item); return <button key={item} type="button" onClick={() => { setVertical(item); setOpenServiceId(null) }} style={vertical === item ? { backgroundColor: theme?.color ?? '#042558', borderColor: theme?.color ?? '#042558', color: theme?.foreground ?? '#fff' } : undefined} className={`cursor-pointer rounded-full border px-4 py-2 text-[10px] font-bold transition ${vertical === item ? '' : 'border-[#d9e0ea] bg-white text-[#66756e] hover:border-[#9db0a7]'}`}>{item}</button> })}</nav>
    </section>

    {filtered.length ? <section className="grid gap-4">{filtered.map((service) => <ServiceRow key={service.id} service={service} open={openServiceId === service.id} onToggle={() => setOpenServiceId((current) => current === service.id ? null : service.id)} />)}</section> : <Empty />}
  </CrmShell>
}

function ServiceRow({ service, open, onToggle }: { service: PortfolioServiceRecord; open: boolean; onToggle: () => void }) {
  const theme = verticalTheme(service.vertical)
  return <article style={{ borderLeftColor: theme.color }} className={`overflow-hidden rounded-2xl border border-l-4 bg-white transition ${open ? 'shadow-[0_14px_36px_rgba(4,37,88,.07)]' : 'border-[#dfe4ec] hover:border-[#afc2b8]'}`}>
    <button type="button" aria-expanded={open} onClick={onToggle} className="grid w-full cursor-pointer grid-cols-[1fr_auto] items-center gap-5 border-0 bg-white p-5 text-left md:grid-cols-[auto_1fr_auto]">
      <span style={{ backgroundColor: theme.soft, color: theme.color }} className="hidden rounded-lg px-2.5 py-1.5 text-[9px] font-extrabold tracking-[.8px] md:block">{service.code}</span>
      <div><div className="flex flex-wrap items-center gap-2"><h3 className="m-0 text-base font-bold tracking-[-.3px] text-[#062a63]">{service.name}</h3><span style={{ backgroundColor: theme.color, color: theme.foreground }} className="rounded-md px-2.5 py-1 text-[8px] font-bold uppercase">{theme.name}</span></div><p className="mt-2 mb-0 text-[11px] leading-5 text-[#6e7e94]">{service.description}</p></div>
      <div className="flex items-center gap-4"><span className="hidden text-right md:block"><strong style={{ color: theme.color }} className="block text-sm">{service.products.length}</strong><small className="text-[8px] text-[#8491a4]">Produtos</small></span><span style={{ backgroundColor: theme.soft, color: theme.color }} className={`grid size-8 place-items-center rounded-full transition ${open ? 'rotate-180' : ''}`}>⌄</span></div>
    </button>

    {open && <div style={{ backgroundColor: theme.soft }} className="border-t border-[#e8ecf3] p-5">
      <div className="mb-4"><p className="m-0 text-[9px] font-extrabold tracking-[1.2px] text-[#71857b]">PRODUTOS DO SERVIÇO</p><p className="mt-1 mb-0 text-[9px] text-[#8491a4]">Consulta de relação, dependências e descrição cadastral.</p></div>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{service.products.map((product) => <article key={product.id} style={{ borderTopColor: theme.color }} className="rounded-xl border border-t-4 border-[#dce2ea] bg-white p-4"><div className="flex items-center justify-between gap-3"><span style={{ color: theme.color }} className="text-[8px] font-extrabold tracking-[.9px]">{product.code}</span><span className="rounded-full bg-[#f0f3f1] px-2 py-1 text-[7px] font-bold text-[#66736d]">{product.relation}</span></div><h4 className="mt-3 mb-1 text-[12px] text-[#123f78]">{product.name}</h4><p className="m-0 text-[9px] leading-4 text-[#76859a]">{product.description}</p>{product.dependency_rule && <p className="mt-3 border-t border-[#edf0f5] pt-3 text-[8px] leading-4 text-[#748179]"><strong>Dependência:</strong> {product.dependency_rule}</p>}</article>)}</div>
    </div>}
  </article>
}

function Summary({ value, label }: { value: number; label: string }) { return <div className="min-w-28 rounded-2xl border border-[#dfe4ec] bg-white px-5 py-4 text-right"><strong className="block text-2xl tracking-[-1px] text-[#042558]">{value}</strong><small className="text-[9px] text-[#7b899e]">{label}</small></div> }
function Empty() { return <div className="rounded-2xl border border-dashed border-[#cad5e4] bg-white p-14 text-center"><h3 className="text-base text-[#123f78]">Nenhum Serviço encontrado</h3><p className="mt-2 text-xs text-[#75859b]">Cadastre ou importe o portfólio no módulo Processos.</p></div> }
