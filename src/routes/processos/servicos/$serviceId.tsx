import { createFileRoute, Link, redirect, useRouter } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { useState, type FormEvent } from 'react'
import { ProcessShell } from '../../../components/ProcessShell'
import type { PortfolioProductRecord } from '../../../lib/domain.types'
import { getPortfolioService, savePortfolioProduct } from '../../../lib/process-portfolio.functions'
import { verticalTheme } from '../../../lib/vertical-theme'

export const Route = createFileRoute('/processos/servicos/$serviceId')({
  beforeLoad: ({ context }) => { if (!context.user) throw redirect({ to: '/login' }) },
  loader: ({ params }) => getPortfolioService({ data: { id: params.serviceId } }),
  component: ServiceDetail,
})

function ServiceDetail() {
  const service = Route.useLoaderData()
  const [creating, setCreating] = useState(false)
  const theme = verticalTheme(service.vertical)
  return <ProcessShell title={service.name} eyebrow={`SERVIÇOS · ${service.code}`} action={<div className="flex gap-2"><button type="button" onClick={() => setCreating((value) => !value)} className="cursor-pointer rounded-[10px] bg-[#042558] px-4 py-2.5 text-[10px] font-bold text-white">＋ Novo Produto</button><Link to="/processos/servicos" className="rounded-[10px] border border-[#d8e0ea] bg-white px-4 py-2.5 text-[10px] font-bold text-[#4d6380] no-underline">← Voltar à lista</Link></div>}>
    {creating && <NewProductForm serviceId={service.id} onClose={() => setCreating(false)} />}
    <div className="grid grid-cols-[1fr_300px] gap-5 max-xl:grid-cols-1">
      <div className="grid gap-5">
        <section style={{ backgroundColor: theme.color, color: theme.foreground }} className="relative overflow-hidden rounded-[20px] p-[clamp(28px,5vw,52px)]"><div className="relative z-[1] max-w-[760px]"><div className="flex flex-wrap gap-2"><span style={{ backgroundColor: theme.foreground, color: theme.color }} className="rounded-full px-3 py-1.5 text-[8px] font-extrabold">{theme.name.toUpperCase()}</span>{service.role && <span className="rounded-full border border-current px-3 py-1.5 text-[8px] font-bold opacity-80">{service.role.toUpperCase()}</span>}</div><h2 className="mt-6 mb-4 text-[clamp(2rem,4vw,3.3rem)] leading-[1.05] font-semibold tracking-[-2px]">{service.name}</h2><p className="max-w-[670px] text-[13px] leading-7 opacity-80">{service.description || 'Serviço sem descrição cadastrada.'}</p></div><div aria-hidden="true" className="absolute -right-20 -bottom-36 size-[310px] rounded-full border border-current opacity-10 shadow-[0_0_0_55px_currentColor,0_0_0_110px_currentColor]" /></section>

        <section className="rounded-[20px] border border-[#dfe4ec] bg-white p-[clamp(24px,4vw,40px)]">
          <div className="flex items-end justify-between border-b border-[#dbe3ed] pb-6"><div><span className="text-[9px] font-extrabold tracking-[1.4px] text-[#536a86]">PRODUTOS VINCULADOS</span><h2 className="mt-2 text-2xl font-bold tracking-[-.8px] text-[#10233f]">{service.products.length} Produtos</h2></div><button type="button" onClick={() => setCreating(true)} className="cursor-pointer border-0 bg-transparent text-[11px] font-bold text-[#0e5b9a]">Adicionar Produto＋</button></div>
          {service.products.length ? <div className="mt-5 grid gap-4">{service.products.map((product) => <ProductCard key={product.id} serviceId={service.id} product={product} />)}</div> : <div className="py-14 text-center"><p className="text-[11px] text-[#52677f]">Este Serviço ainda não possui Produtos.</p><button type="button" onClick={() => setCreating(true)} className="mt-3 cursor-pointer rounded-[10px] border-0 bg-[#042558] px-4 py-2.5 text-[10px] font-bold text-white">Criar primeiro Produto</button></div>}
        </section>
      </div>

      <aside className="grid content-start gap-4">
        <section style={{ borderTopColor: theme.color }} className="rounded-2xl border border-t-4 border-[#dfe4ec] bg-white p-5"><p className="text-[9px] font-extrabold tracking-[1.3px] text-[#7b899e]">SOBRE O SERVIÇO</p><Info label="Código" value={service.code} /><Info label="Vertical" value={theme.name} /><Info label="Papel" value={service.role || 'Não informado'} /><Info label="Status" value={service.status === 'active' ? 'Ativo' : service.status} /></section>
        {service.notes && <section className="rounded-2xl border border-[#d5e2da] bg-[#edf2f9] p-5"><p className="text-[9px] font-extrabold tracking-[1.3px] text-[#355a88]">OBSERVAÇÕES DE CADASTRO</p><p className="mt-4 text-[10px] leading-5 text-[#62738a]">{service.notes}</p></section>}
      </aside>
    </div>
  </ProcessShell>
}

function NewProductForm({ serviceId, onClose }: { serviceId: string; onClose: () => void }) {
  const save = useServerFn(savePortfolioProduct)
  const router = useRouter()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setError('')
    const form = new FormData(event.currentTarget)
    try {
      await save({ data: { serviceId, code: value(form, 'code').toUpperCase(), name: value(form, 'name'), relation: value(form, 'relation'), dependency: value(form, 'dependency'), description: value(form, 'description'), standaloneSale: value(form, 'standaloneSale'), scope: lines(form, 'scope'), deliverables: lines(form, 'deliverables'), conclusionCriteria: value(form, 'conclusionCriteria'), prospectingQuestions: lines(form, 'prospectingQuestions') } })
      onClose()
      await router.invalidate()
    } catch (caught) {
      console.error(caught)
      setError('Não foi possível criar o Produto. Confira os campos e o código informado.')
      setSaving(false)
    }
  }

  return <section className="mb-6 rounded-[20px] border border-[#cfd9e7] bg-white p-6"><div className="flex items-center justify-between"><div><p className="m-0 text-[9px] font-extrabold tracking-[1.3px] text-[#71859f]">CADASTRO MANUAL</p><h2 className="mt-1 text-lg font-bold">Novo Produto</h2></div><button type="button" onClick={onClose} className="cursor-pointer border-0 bg-transparent text-xl text-[#6a7a91]">×</button></div><form onSubmit={submit} className="mt-5 grid grid-cols-2 gap-4 max-md:grid-cols-1"><Field name="code" label="Código" placeholder="Ex.: PES-06-P01" required /><Field name="name" label="Nome do Produto" required /><label className="grid gap-1.5 text-[9px] font-bold text-[#5c6d84]">Relação<select name="relation" defaultValue="Opcional" className="h-11 rounded-[10px] border border-[#d8e0ea] bg-[#fafbfe] px-3 text-[11px] font-normal outline-none"><option>Obrigatório</option><option>Opcional</option><option>Condicional</option><option>Obrigatório / condicional</option><option>Opcional / condicional</option><option>Independente</option><option>Produto principal</option></select></label><Field name="dependency" label="Dependência / Regra" placeholder="Ex.: P01 + P02" /><label className="col-span-full grid gap-1.5 text-[9px] font-bold text-[#5c6d84]">Descrição<textarea name="description" required rows={4} className="resize-y rounded-[10px] border border-[#d8e0ea] bg-[#fafbfe] p-3 text-[11px] font-normal outline-none focus:border-[#507caf]" /></label><div className="col-span-full flex items-center justify-end gap-3">{error && <p className="mr-auto text-[10px] text-[#963d35]">{error}</p>}<button type="button" onClick={onClose} className="cursor-pointer rounded-[10px] border border-[#d8e0ea] bg-white px-4 py-2.5 text-[10px] font-bold">Cancelar</button><button disabled={saving} className="cursor-pointer rounded-[10px] border-0 bg-[#042558] px-5 py-2.5 text-[10px] font-bold text-white disabled:opacity-50">{saving ? 'Salvando…' : 'Criar Produto'}</button></div></form></section>
}

function ProductCard({ serviceId, product }: { serviceId: string; product: PortfolioProductRecord }) {
  return <Link
    to="/processos/servicos/$serviceId/produtos/$productId"
    params={{ serviceId, productId: product.id }}
    search={{ view: 'commercial' }}
    className="group block rounded-2xl border border-[#cfd9e6] bg-white p-5 text-[#17231e] no-underline shadow-[0_5px_16px_#16345808] transition hover:-translate-y-0.5 hover:border-[#85a7ca] hover:shadow-[0_14px_30px_#16345816]"
  >
    <div className="flex flex-wrap items-start gap-4">
      <span className="rounded-lg bg-[#e9f0fa] px-3 py-2 text-[10px] font-extrabold tracking-[.4px] text-[#145d9b]">{product.code}</span>
      <div className="min-w-0 flex-1">
        <strong className="text-[14px] font-extrabold text-[#142945] group-hover:text-[#0e5b9a]">{product.name}</strong>
        <p className="mt-2.5 mb-0 text-[12px] leading-6 font-medium text-[#405572]">{product.description}</p>
      </div>
      <RelationBadge relation={product.relation} />
      <span className="pt-1 text-lg font-bold text-[#4f7398] transition group-hover:translate-x-1">→</span>
    </div>
    <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-[#e1e7ef] pt-4 text-[10px] font-medium text-[#52667f]">
      <span><strong className="text-[#263d59]">Venda isolada:</strong> {product.standalone_sale}</span>
      <span><strong className="text-[#263d59]">Dependência:</strong> {product.dependency_rule || '—'}</span>
      <span className="ml-auto font-bold text-[#0e5b9a]">Ver detalhes</span>
    </div>
  </Link>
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

function Field({ name, label, placeholder, required = false }: { name: string; label: string; placeholder?: string; required?: boolean }) { return <label className="grid gap-1.5 text-[9px] font-bold text-[#5c6d84]">{label}<input name={name} placeholder={placeholder} required={required} className="h-11 rounded-[10px] border border-[#d8e0ea] bg-[#fafbfe] px-3 text-[11px] font-normal outline-none focus:border-[#507caf]" /></label> }
function Info({ label, value }: { label: string; value: string }) { return <div className="mt-4 flex items-center justify-between gap-3 border-b border-[#edf0f5] pb-3 last:border-0"><span className="text-[9px] text-[#7b899e]">{label}</span><strong className="text-right text-[10px]">{value}</strong></div> }
function value(form: FormData, name: string) { return String(form.get(name) ?? '').trim() }
function lines(form: FormData, name: string) { return value(form, name).split(/\r?\n/).map((item) => item.trim()).filter(Boolean) }
