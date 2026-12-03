import { createFileRoute, Link, redirect, useNavigate, useRouter } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { useMemo, useState, type CSSProperties, type FormEvent } from 'react'
import { ProcessShell } from '../../../components/ProcessShell'
import { listPortfolioServices, savePortfolioProduct, savePortfolioService } from '../../../lib/process-portfolio.functions'
import { verticalNames, verticalTheme } from '../../../lib/vertical-theme'
import type { PortfolioServiceRecord } from '../../../lib/domain.types'

export const Route = createFileRoute('/processos/servicos/')({
  beforeLoad: ({ context }) => { if (!context.user) throw redirect({ to: '/login' }) },
  loader: () => listPortfolioServices(),
  component: ServicesLibrary,
})

function ServicesLibrary() {
  const services = Route.useLoaderData()
  const [search, setSearch] = useState('')
  const [vertical, setVertical] = useState('Todas')
  const [addMode, setAddMode] = useState<'menu' | 'service' | 'product' | null>(null)
  const verticals = useMemo(() => ['Todas', ...new Set(services.map((service) => service.vertical))], [services])
  const filtered = useMemo(() => {
    const term = search.trim().toLocaleLowerCase('pt-BR')
    return services.filter((service) => (vertical === 'Todas' || service.vertical === vertical) && (!term || [service.name, service.description, service.code, service.vertical].some((value) => value.toLocaleLowerCase('pt-BR').includes(term))))
  }, [services, search, vertical])
  const productCount = services.reduce((total, service) => total + service.products.length, 0)

  return <ProcessShell title="Serviços" eyebrow="PROCESSOS · CADASTRO MESTRE" action={<div className="relative"><button type="button" aria-expanded={addMode === 'menu'} onClick={() => setAddMode((value) => value === 'menu' ? null : 'menu')} className="cursor-pointer rounded-[10px] border-0 bg-[#042558] px-4 py-2.5 text-[11px] font-bold text-white">＋ Adicionar</button>{addMode === 'menu' && <div className="absolute top-[calc(100%+8px)] right-0 z-30 grid w-56 gap-1 rounded-xl border border-[#d8e0ea] bg-white p-2 shadow-[0_16px_45px_rgba(20,53,43,.18)]"><button type="button" onClick={() => setAddMode('service')} className="cursor-pointer rounded-lg border-0 bg-transparent px-3 py-3 text-left hover:bg-[#f1f5f2]"><strong className="block text-[11px] text-[#123f78]">Adicionar Serviço</strong><small className="mt-1 block text-[8px] text-[#7b899e]">Criar um novo agrupador macro</small></button><button type="button" onClick={() => setAddMode('product')} className="cursor-pointer rounded-lg border-0 bg-transparent px-3 py-3 text-left hover:bg-[#f1f5f2]"><strong className="block text-[11px] text-[#123f78]">Adicionar Produto</strong><small className="mt-1 block text-[8px] text-[#7b899e]">Vincular a um Serviço existente</small></button></div>}</div>}>
    {addMode === 'service' && <NewServiceForm onClose={() => setAddMode(null)} />}
    {addMode === 'product' && <NewProductForm services={services} onClose={() => setAddMode(null)} />}
    <section className="flex items-end justify-between gap-6 max-lg:flex-col max-lg:items-start"><div className="max-w-[650px]"><span className="text-[8px] font-extrabold tracking-[1.3px] text-[#71859f]">PORTFÓLIO CADASTRADO</span><h2 className="mt-1.5 mb-2 text-[clamp(1.35rem,2vw,1.75rem)] font-extrabold tracking-[-.8px] text-[#062a63]">Serviços e produtos</h2><p className="text-[11px] leading-5 text-[#707f92]">Consulte o Cadastro Mestre ou adicione novos serviços e produtos ao portfólio.</p></div><div className="flex gap-2"><Summary value={services.length} label="Serviços" /><Summary value={productCount} label="Produtos" /></div></section>

    <section className="mt-5 rounded-2xl border border-[#d5dfea] bg-white p-3 shadow-[0_5px_18px_rgba(4,37,88,.04)]">
      <div className="relative"><svg viewBox="0 0 24 24" className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 fill-none stroke-[#6c7b91] stroke-2"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar por nome, código, vertical ou descrição…" className="h-10 w-full rounded-[10px] border border-[#dce2ea] bg-[#fafbfe] pr-4 pl-10 text-[11px] outline-none transition placeholder:text-[#96a0b0] focus:border-[#507caf] focus:ring-3 focus:ring-[#507caf12]" /></div>
      <div className="mt-2.5 flex flex-wrap gap-1.5">{verticals.map((item) => { const theme = item === 'Todas' ? null : verticalTheme(item); return <button key={item} type="button" onClick={() => setVertical(item)} style={vertical === item ? { backgroundColor: theme?.color ?? '#042558', borderColor: theme?.color ?? '#042558', color: theme?.foreground ?? '#fff' } : undefined} className={`cursor-pointer rounded-full border px-3 py-1.5 text-[9px] font-bold transition-all duration-200 ${vertical === item ? 'shadow-sm' : 'border-[#dce2ea] bg-white text-[#53657c] hover:border-[#aebed6] hover:bg-[#f8faff]'}`}>{sentenceCase(item)}</button> })}</div>
    </section>

    <div className="mt-5 flex items-center justify-between"><p className="m-0 text-[10px] text-[#76859a]"><strong className="text-[#26362f]">{filtered.length}</strong> resultado(s)</p><span className="text-[9px] text-[#8d98a8]">Ordenado por vertical e código</span></div>
    {filtered.length ? <section className="mt-3 grid grid-cols-2 gap-3.5 max-xl:grid-cols-1">{filtered.map((service) => <ServiceCard key={service.id} service={service} />)}</section> : <div className="mt-3 rounded-2xl border border-dashed border-[#cad5e4] bg-white py-16 text-center"><span className="mx-auto grid size-12 place-items-center rounded-full bg-[#edf2f9] text-xl text-[#668176]">⌕</span><h3 className="mt-4 text-sm">Nenhum Serviço cadastrado</h3><p className="mt-1 text-[10px] text-[#88948e]">Utilize o botão “Adicionar” para criar o primeiro Serviço.</p></div>}
  </ProcessShell>
}

function NewServiceForm({ onClose }: { onClose: () => void }) {
  const save = useServerFn(savePortfolioService)
  const router = useRouter()
  const navigate = useNavigate()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setError('')
    const form = new FormData(event.currentTarget)
    try {
      const result = await save({ data: { code: value(form, 'code').toUpperCase(), name: value(form, 'name'), vertical: value(form, 'vertical'), role: value(form, 'role'), description: value(form, 'description'), notes: value(form, 'notes') } })
      await router.invalidate()
      await navigate({ to: '/processos/servicos/$serviceId', params: { serviceId: result.id } })
    } catch (caught) {
      console.error(caught)
      setError('Não foi possível criar o Serviço. Confira se o código já está em uso.')
      setSaving(false)
    }
  }

  return <section className="mb-6 rounded-[20px] border border-[#cfd9e7] bg-white p-6"><div className="flex items-center justify-between"><div><p className="m-0 text-[9px] font-extrabold tracking-[1.3px] text-[#71859f]">CADASTRO MANUAL</p><h2 className="mt-1 text-lg font-bold">Novo Serviço</h2></div><button type="button" onClick={onClose} className="cursor-pointer border-0 bg-transparent text-xl text-[#6a7a91]">×</button></div><form onSubmit={submit} className="mt-5 grid grid-cols-2 gap-4 max-md:grid-cols-1"><Field name="code" label="Código" placeholder="Ex.: PES-06" required /><Field name="name" label="Nome do Serviço" required /><label className="grid gap-1.5 text-[9px] font-bold text-[#5c6d84]">Vertical<select name="vertical" required className="h-11 rounded-[10px] border border-[#d8e0ea] bg-[#fafbfe] px-3 text-[11px] font-normal outline-none">{verticalNames.map((name) => <option key={name}>{name}</option>)}</select></label><Field name="role" label="Papel" placeholder="Ex.: Estruturação / Recorrência" /><TextArea name="description" label="Descrição" required /><TextArea name="notes" label="Observações de cadastro" /><div className="col-span-full flex items-center justify-end gap-3">{error && <p className="mr-auto text-[10px] text-[#963d35]">{error}</p>}<button type="button" onClick={onClose} className="cursor-pointer rounded-[10px] border border-[#d8e0ea] bg-white px-4 py-2.5 text-[10px] font-bold">Cancelar</button><button disabled={saving} className="cursor-pointer rounded-[10px] border-0 bg-[#042558] px-5 py-2.5 text-[10px] font-bold text-white disabled:opacity-50">{saving ? 'Salvando…' : 'Criar Serviço'}</button></div></form></section>
}

function NewProductForm({ services, onClose }: { services: PortfolioServiceRecord[]; onClose: () => void }) {
  const save = useServerFn(savePortfolioProduct)
  const router = useRouter()
  const navigate = useNavigate()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setError('')
    const form = new FormData(event.currentTarget)
    const serviceId = value(form, 'serviceId')
    try {
      await save({ data: { serviceId, code: value(form, 'code').toUpperCase(), name: value(form, 'name'), relation: value(form, 'relation'), dependency: value(form, 'dependency'), description: value(form, 'description'), standaloneSale: 'Não informado', scope: [], deliverables: [], conclusionCriteria: '', prospectingQuestions: [] } })
      await router.invalidate()
      await navigate({ to: '/processos/servicos/$serviceId', params: { serviceId } })
    } catch (caught) {
      console.error(caught)
      setError('Não foi possível criar o Produto. Confira o código e o Serviço selecionado.')
      setSaving(false)
    }
  }

  return <section className="mb-6 rounded-[20px] border border-[#cfd9e7] bg-white p-6"><div className="flex items-center justify-between"><div><p className="m-0 text-[9px] font-extrabold tracking-[1.3px] text-[#71859f]">CADASTRO MANUAL</p><h2 className="mt-1 text-lg font-bold">Novo Produto</h2><p className="mt-1 text-[9px] text-[#7b899e]">O Produto será criado dentro do Serviço selecionado.</p></div><button type="button" onClick={onClose} className="cursor-pointer border-0 bg-transparent text-xl text-[#6a7a91]">×</button></div>{services.length ? <form onSubmit={submit} className="mt-5 grid grid-cols-2 gap-4 max-md:grid-cols-1"><label className="col-span-full grid gap-1.5 text-[9px] font-bold text-[#5c6d84]">Serviço de destino<select name="serviceId" required defaultValue="" className="h-11 rounded-[10px] border border-[#d8e0ea] bg-[#fafbfe] px-3 text-[11px] font-normal outline-none focus:border-[#507caf]"><option value="" disabled>Selecione o Serviço</option>{services.map((service) => <option key={service.id} value={service.id}>{service.code} · {service.name} · {service.vertical}</option>)}</select></label><Field name="code" label="Código do Produto" placeholder="Ex.: PES-06-P01" required /><Field name="name" label="Nome do Produto" required /><label className="grid gap-1.5 text-[9px] font-bold text-[#5c6d84]">Relação<select name="relation" defaultValue="Opcional" className="h-11 rounded-[10px] border border-[#d8e0ea] bg-[#fafbfe] px-3 text-[11px] font-normal outline-none"><option>Obrigatório</option><option>Opcional</option><option>Condicional</option><option>Obrigatório / condicional</option><option>Opcional / condicional</option><option>Independente</option><option>Produto principal</option></select></label><Field name="dependency" label="Dependência / Regra" placeholder="Ex.: P01 + P02" /><label className="col-span-full grid gap-1.5 text-[9px] font-bold text-[#5c6d84]">Descrição cadastral<textarea name="description" required rows={4} className="resize-y rounded-[10px] border border-[#d8e0ea] bg-[#fafbfe] p-3 text-[11px] font-normal outline-none focus:border-[#507caf]" /></label><div className="col-span-full flex items-center justify-end gap-3">{error && <p className="mr-auto text-[10px] text-[#963d35]">{error}</p>}<button type="button" onClick={onClose} className="cursor-pointer rounded-[10px] border border-[#d8e0ea] bg-white px-4 py-2.5 text-[10px] font-bold">Cancelar</button><button disabled={saving} className="cursor-pointer rounded-[10px] border-0 bg-[#042558] px-5 py-2.5 text-[10px] font-bold text-white disabled:opacity-50">{saving ? 'Salvando…' : 'Criar Produto'}</button></div></form> : <div className="mt-5 rounded-xl border border-dashed border-[#d3ddd7] bg-[#fafbfe] p-8 text-center"><p className="text-[10px] text-[#6c7b91]">Cadastre primeiro um Serviço para poder adicionar Produtos.</p><button type="button" onClick={onClose} className="mt-3 cursor-pointer rounded-lg border border-[#d8e0ea] bg-white px-4 py-2 text-[9px] font-bold">Fechar</button></div>}</section>
}

function ServiceCard({ service }: { service: PortfolioServiceRecord }) {
  const theme = verticalTheme(service.vertical)
  return <Link
    to="/processos/servicos/$serviceId"
    params={{ serviceId: service.id }}
    style={{ '--service-color': theme.color, '--service-soft': theme.soft } as CSSProperties}
    className="group relative flex min-h-[252px] flex-col overflow-hidden rounded-[20px] border border-[#d8e1ed] bg-white p-6 text-[#17231e] no-underline shadow-[0_8px_24px_rgba(4,37,88,.06)] transition-all duration-300 hover:-translate-y-1 hover:border-[var(--service-color)] hover:shadow-[0_18px_42px_rgba(4,37,88,.14)]"
  >
    <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1.5 bg-[var(--service-color)]" />
    <span aria-hidden="true" className="absolute -top-16 -right-16 size-40 rounded-full bg-[var(--service-soft)] opacity-80 transition-transform duration-300 group-hover:scale-110" />
    <div className="relative flex items-start justify-between gap-4">
      <div className="flex items-center gap-3">
        <span style={{ backgroundColor: theme.soft, color: theme.color }} className="grid size-11 place-items-center rounded-xl text-[11px] font-extrabold tracking-[.7px] ring-1 ring-black/5">{service.code}</span>
        <div><span className="block text-[8px] font-bold tracking-[.9px] text-[#8a97a8]">VERTICAL</span><span style={{ color: theme.color }} className="mt-0.5 block text-[10px] font-bold">{sentenceCase(theme.name)}</span></div>
      </div>
      <span style={{ color: theme.color }} className="grid size-9 place-items-center rounded-full border border-current bg-white text-base transition-all duration-300 group-hover:translate-x-1 group-hover:bg-[var(--service-color)] group-hover:text-white">→</span>
    </div>
    <h3 className="relative mt-6 mb-2 text-[17px] leading-6 font-extrabold tracking-[-.35px] text-[#10233f]">{service.name}</h3>
    <p className="relative line-clamp-2 min-h-10 text-[11px] leading-5 text-[#667890]">{service.description || 'Serviço sem descrição cadastrada.'}</p>
    <div className="relative mt-auto flex items-center gap-2 border-t border-[#e8edf4] pt-4">
      {service.role && <span className="rounded-full bg-[#f1f5fa] px-2.5 py-1.5 text-[8px] font-semibold text-[#63748a]">{service.role}</span>}
      <span className="ml-auto flex items-center gap-1.5 text-[9px] font-semibold text-[#52647b]"><strong style={{ color: theme.color }} className="text-[13px]">{service.products.length}</strong> Produtos</span>
    </div>
  </Link>
}

function Field({ name, label, placeholder, required = false }: { name: string; label: string; placeholder?: string; required?: boolean }) { return <label className="grid gap-1.5 text-[9px] font-bold text-[#5c6d84]">{label}<input name={name} placeholder={placeholder} required={required} className="h-11 rounded-[10px] border border-[#d8e0ea] bg-[#fafbfe] px-3 text-[11px] font-normal outline-none focus:border-[#507caf]" /></label> }
function TextArea({ name, label, required = false }: { name: string; label: string; required?: boolean }) { return <label className="grid gap-1.5 text-[9px] font-bold text-[#5c6d84]">{label}<textarea name={name} required={required} rows={3} className="resize-y rounded-[10px] border border-[#d8e0ea] bg-[#fafbfe] p-3 text-[11px] font-normal outline-none focus:border-[#507caf]" /></label> }
function Summary({ value, label }: { value: number; label: string }) { return <div className="min-w-24 rounded-xl border border-[#d8e1eb] bg-white px-4 py-2.5 text-right shadow-[0_4px_14px_rgba(4,37,88,.03)]"><strong className="block text-[19px] leading-none tracking-[-.7px] text-[#042558]">{value}</strong><small className="mt-1 block text-[8px] text-[#7b899e]">{label}</small></div> }
function sentenceCase(value: string) { const normalized = value.toLocaleLowerCase('pt-BR'); return normalized.charAt(0).toLocaleUpperCase('pt-BR') + normalized.slice(1) }
function value(form: FormData, name: string) { return String(form.get(name) ?? '').trim() }
