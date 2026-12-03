import { Link } from '@tanstack/react-router'
import { useMemo, useState } from 'react'
import type { PortfolioServiceRecord } from '../lib/domain.types'
import { verticalTheme } from '../lib/vertical-theme'

type TemplateMode = 'commercial' | 'execution'

export function TemplateLibrary({ services, mode }: { services: PortfolioServiceRecord[]; mode: TemplateMode }) {
  const [search, setSearch] = useState('')
  const [vertical, setVertical] = useState('Todas')
  const verticals = useMemo(() => ['Todas', ...new Set(services.map((service) => service.vertical))], [services])
  const templates = useMemo(() => services.flatMap((service) => service.products
    .filter((product) => mode === 'commercial' || product.has_execution_template)
    .map((product) => ({ product, service }))), [services, mode])
  const filtered = useMemo(() => {
    const term = search.trim().toLocaleLowerCase('pt-BR')
    return templates.filter(({ product, service }) =>
      (vertical === 'Todas' || service.vertical === vertical) &&
      (!term || [product.code, product.name, product.description, service.name, service.vertical].some((value) => value.toLocaleLowerCase('pt-BR').includes(term))))
  }, [templates, search, vertical])

  return <>
    <section className="rounded-2xl border border-[#cfd9e5] bg-white p-3 shadow-[0_5px_18px_rgba(4,37,88,.04)]">
      <div className="relative"><svg viewBox="0 0 24 24" className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 fill-none stroke-[#6c7b91] stroke-2"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar por nome, código, serviço ou vertical…" className="h-10 w-full rounded-[10px] border border-[#dce2ea] bg-[#fafbfe] pr-4 pl-10 text-[11px] outline-none transition placeholder:text-[#96a0b0] focus:border-[#507caf] focus:ring-3 focus:ring-[#507caf12]" /></div>
      <div className="mt-2.5 flex flex-wrap gap-1.5">{verticals.map((item) => { const theme = item === 'Todas' ? null : verticalTheme(item); return <button key={item} type="button" onClick={() => setVertical(item)} style={vertical === item ? { backgroundColor: theme?.color ?? '#042558', borderColor: theme?.color ?? '#042558', color: theme?.foreground ?? '#fff' } : undefined} className={`cursor-pointer rounded-full border px-3 py-1.5 text-[9px] font-bold transition ${vertical === item ? 'shadow-sm' : 'border-[#dce2ea] bg-white text-[#53657c] hover:border-[#aebed6]'}`}>{sentenceCase(item)}</button> })}</div>
    </section>
    <div className="mt-4 flex items-center justify-between"><p className="text-[10px] text-[#76859a]"><strong className="text-[#243b58]">{filtered.length}</strong> template(s)</p><span className="text-[9px] text-[#8d98a8]">Organizados por vertical e código</span></div>
    {filtered.length ? <section className="mt-3 grid grid-cols-2 gap-3 max-xl:grid-cols-1">{filtered.map(({ product, service }) => <TemplateCard key={`${service.id}-${product.id}`} product={product} service={service} mode={mode} />)}</section> : <section className="mt-3 rounded-2xl border border-dashed border-[#cad5e4] bg-white py-14 text-center"><h2 className="text-[14px] font-extrabold text-[#173f6d]">Nenhum template encontrado</h2><p className="mt-2 text-[10px] text-[#7b899e]">Ajuste os filtros ou complete os templates dos produtos.</p></section>}
  </>
}

function TemplateCard({ product, service, mode }: { product: PortfolioServiceRecord['products'][number]; service: PortfolioServiceRecord; mode: TemplateMode }) {
  const theme = verticalTheme(service.vertical)
  return <Link to="/processos/servicos/$serviceId/produtos/$productId" params={{ serviceId: service.id, productId: product.id }} search={{ view: mode }} className="group overflow-hidden rounded-2xl border border-[#d5dfea] bg-white text-[#243b58] no-underline shadow-[0_5px_18px_rgba(4,37,88,.04)] transition hover:-translate-y-0.5 hover:border-[#b6c7d8] hover:shadow-[0_12px_28px_rgba(4,37,88,.09)]">
    <div style={{ backgroundColor: theme.color }} className="h-1" />
    <div className="p-5"><div className="flex items-start justify-between gap-3"><span style={{ backgroundColor: theme.soft, color: theme.color }} className="rounded-lg px-2.5 py-1.5 text-[9px] font-extrabold">{product.code}</span><span className="text-[#71869d] transition group-hover:translate-x-1">→</span></div><h2 className="mt-4 text-[15px] font-extrabold text-[#102f58]">{product.name}</h2><p className="mt-2 line-clamp-2 min-h-10 text-[10px] leading-5 text-[#6c7c90]">{product.description || 'Produto sem descrição cadastrada.'}</p><div className="mt-4 flex items-center justify-between border-t border-[#e8edf3] pt-3"><span className="text-[9px] font-bold" style={{ color: theme.color }}>{theme.name}</span><span className="text-[8px] text-[#8390a1]">{service.code} · {service.name}</span></div></div>
  </Link>
}

function sentenceCase(value: string) { const normalized = value.toLocaleLowerCase('pt-BR'); return normalized.charAt(0).toLocaleUpperCase('pt-BR') + normalized.slice(1) }
