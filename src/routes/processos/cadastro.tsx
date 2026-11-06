import { createFileRoute, redirect, useNavigate, useRouter } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { useMemo, useRef, useState } from 'react'
import { ProcessShell } from '../../components/ProcessShell'
import { readPortfolioPdf, type PortfolioAnalysis, type PortfolioService } from '../../lib/portfolio-pdf'
import { importPortfolio } from '../../lib/process-portfolio.functions'
import { verticalTheme } from '../../lib/vertical-theme'

export const Route = createFileRoute('/processos/cadastro')({
  beforeLoad: ({ context }) => { if (!context.user) throw redirect({ to: '/login' }) },
  component: ProcessImport,
})

type AnalysisState = 'idle' | 'ready' | 'processing' | 'done' | 'error'

function ProcessImport() {
  const inputRef = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [state, setState] = useState<AnalysisState>('idle')
  const [analysis, setAnalysis] = useState<PortfolioAnalysis | null>(null)
  const [error, setError] = useState('')

  function selectFile(selected?: File) {
    if (!selected) return
    if (selected.type !== 'application/pdf' && !selected.name.toLowerCase().endsWith('.pdf')) {
      setError('Selecione um arquivo PDF válido.')
      setState('error')
      return
    }
    if (selected.size > 20 * 1024 * 1024) {
      setError('O PDF ultrapassa o limite de 20 MB.')
      setState('error')
      return
    }
    setFile(selected)
    setAnalysis(null)
    setError('')
    setState('ready')
  }

  async function analyze() {
    if (!file) return
    setState('processing')
    setError('')
    try {
      const result = await readPortfolioPdf(file)
      setAnalysis(result)
      setState('done')
    } catch (caught) {
      console.error(caught)
      setError('Não foi possível interpretar este PDF. Confira se ele contém texto selecionável e tente novamente.')
      setState('error')
    }
  }

  function reset() {
    setFile(null)
    setAnalysis(null)
    setError('')
    setState('idle')
    if (inputRef.current) inputRef.current.value = ''
  }

  return <ProcessShell title="Cadastro por PDF" eyebrow="PROCESSOS · CADASTRO MESTRE" action={<span className="rounded-full border border-[#dbe3de] bg-white px-3 py-2 text-[9px] font-bold text-[#63716a]">Leitura local e revisão assistida</span>}>
    <div className="mx-auto max-w-[1180px]">
      {state === 'done' && analysis && file
        ? <AnalysisResult fileName={file.name} analysis={analysis} onReset={reset} />
        : <>
          <div className="mb-8 max-w-[760px]"><span className="text-[9px] font-extrabold tracking-[1.5px] text-[#71859f]">NOVO CADASTRO MESTRE</span><h2 className="mt-2 mb-3 text-[clamp(1.8rem,3vw,2.7rem)] font-semibold tracking-[-1.5px] text-[#062a63]">Importe Serviços e Produtos do seu portfólio.</h2><p className="text-[13px] leading-6 text-[#707d77]">O sistema identifica Verticais, Serviços, Produtos, relações e dependências. Nada é publicado antes da sua revisão.</p></div>
          <section className="grid grid-cols-[1fr_340px] gap-5 max-lg:grid-cols-1">
            <div className="rounded-[20px] border border-[#dce2ea] bg-white p-5">
              <button type="button" onClick={() => inputRef.current?.click()} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); selectFile(event.dataTransfer.files[0]) }} className={`grid min-h-[360px] w-full cursor-pointer place-content-center rounded-2xl border-2 border-dashed px-8 text-center transition ${file ? 'border-[#8fc66a] bg-[#f6faf2]' : 'border-[#cfd9d3] bg-[#fafbfe] hover:border-[#82ad94] hover:bg-[#f6f9f7]'}`}>
                <input ref={inputRef} type="file" accept="application/pdf,.pdf" className="hidden" onChange={(event) => selectFile(event.target.files?.[0])} />
                <span className={`mx-auto grid size-16 place-items-center rounded-2xl ${file ? 'bg-[#dff0d5] text-[#477a2c]' : 'bg-[#edf2f9] text-[#175d9c]'}`}><PdfIcon /></span>
                {file ? <><strong className="mt-5 text-sm">{file.name}</strong><small className="mt-2 text-[10px] text-[#7e8a84]">{formatBytes(file.size)} · PDF pronto para leitura</small><span className="mt-5 text-[10px] font-bold text-[#175d9c]">Clique para substituir</span></> : <><strong className="mt-5 text-sm">Arraste seu PDF para cá</strong><small className="mt-2 text-[10px] text-[#7e8a84]">ou clique para selecionar no computador</small><span className="mt-5 text-[9px] text-[#96a0b0]">PDF · máximo de 20 MB</span></>}
              </button>
              {error && <div role="alert" className="mt-4 rounded-xl border border-[#edc9c5] bg-[#fff5f3] px-4 py-3 text-[10px] text-[#963d35]">{error}</div>}
              <div className="mt-4 flex items-center justify-between gap-4 max-sm:flex-col max-sm:items-stretch"><p className="m-0 text-[10px] text-[#8a958f]">A leitura acontece no navegador; o documento só será salvo após confirmação.</p><button type="button" disabled={!file || state === 'processing'} onClick={analyze} className="min-w-[210px] cursor-pointer rounded-[10px] border-0 bg-[#042558] px-5 py-3 text-[11px] font-bold text-white disabled:cursor-not-allowed disabled:opacity-40">{state === 'processing' ? 'Interpretando PDF…' : 'Ler Serviços e Produtos →'}</button></div>
            </div>
            <aside className="rounded-[20px] bg-[#042558] p-6 text-white"><p className="text-[9px] font-bold tracking-[1.4px] text-[#a6bad3]">O QUE SERÁ IDENTIFICADO</p><div className="mt-7 grid gap-6"><ReadItem number="01" title="Verticais">Categorias que organizam o portfólio.</ReadItem><ReadItem number="02" title="Serviços">Código, nome, papel, descrição e observações.</ReadItem><ReadItem number="03" title="Produtos">Código, nome e descrição cadastral.</ReadItem><ReadItem number="04" title="Vínculos">Relação, obrigatoriedade e dependências.</ReadItem></div><div className="mt-8 rounded-xl border border-white/10 bg-white/[.06] p-4 text-[10px] leading-5 text-[#c4d3e6]">O resultado será apresentado na mesma estrutura do cadastro manual para conferência antes da publicação.</div></aside>
          </section>
        </>}
    </div>
  </ProcessShell>
}

function AnalysisResult({ fileName, analysis, onReset }: { fileName: string; analysis: PortfolioAnalysis; onReset: () => void }) {
  const [vertical, setVertical] = useState('Todas')
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const importFn = useServerFn(importPortfolio)
  const navigate = useNavigate()
  const router = useRouter()
  const verticals = useMemo(() => ['Todas', ...new Set(analysis.services.map((service) => service.vertical))], [analysis])
  const visibleServices = vertical === 'Todas' ? analysis.services : analysis.services.filter((service) => service.vertical === vertical)
  const productCount = analysis.services.reduce((total, service) => total + service.products.length, 0)

  async function addToServices() {
    setSaving(true)
    setSaveError('')
    try {
      await importFn({ data: { services: analysis.services } })
      await router.invalidate()
      await navigate({ to: '/processos/servicos' })
    } catch (caught) {
      console.error(caught)
      setSaveError('Não foi possível adicionar o cadastro. Verifique sua permissão e tente novamente.')
      setSaving(false)
    }
  }

  return <div className="grid gap-5">
    <section className="overflow-hidden rounded-[20px] border border-[#dce2ea] bg-white">
      <div className="flex flex-wrap items-center gap-4 border-b border-[#e8ecf3] bg-[#f8faff] p-6"><span className="grid size-12 place-items-center rounded-xl bg-[#dff0d5] text-xl font-bold text-[#477a2c]">✓</span><div className="min-w-0 flex-1"><p className="m-0 text-[9px] font-extrabold tracking-[1.3px] text-[#618054]">LEITURA CONCLUÍDA · {analysis.pageCount} PÁGINAS</p><h3 className="mt-1 truncate text-base font-bold">{fileName}</h3></div><button type="button" onClick={onReset} className="cursor-pointer rounded-[10px] border border-[#d8e0ea] bg-white px-4 py-2.5 text-[10px] font-bold text-[#52657e]">Ler outro PDF</button><button type="button" disabled={saving || !analysis.services.length} onClick={addToServices} className="cursor-pointer rounded-[10px] border-0 bg-[#042558] px-5 py-2.5 text-[10px] font-bold text-white disabled:cursor-not-allowed disabled:opacity-50">{saving ? 'Adicionando…' : 'Adicionar a Serviços →'}</button></div>
      <div className="grid grid-cols-3 divide-x divide-[#e8ecf3] max-sm:grid-cols-1 max-sm:divide-x-0 max-sm:divide-y"><Metric value={verticals.length - 1} label="Verticais" /><Metric value={analysis.services.length} label="Serviços" expected={18} /><Metric value={productCount} label="Produtos" expected={88} /></div>
    </section>

    {saveError && <div role="alert" className="rounded-xl border border-[#edc9c5] bg-[#fff5f3] px-4 py-3 text-[10px] text-[#963d35]">{saveError}</div>}

    {analysis.warnings.length > 0 && <section className="rounded-2xl border border-[#ead9ad] bg-[#fffaf0] p-4"><strong className="text-[10px] text-[#765a19]">Pontos para revisar</strong>{analysis.warnings.map((warning) => <p key={warning} className="mt-2 mb-0 text-[10px] text-[#806d3f]">• {warning}</p>)}</section>}

    <section className="rounded-[20px] border border-[#dce2ea] bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-4"><div><p className="m-0 text-[9px] font-extrabold tracking-[1.3px] text-[#71859f]">REVISÃO DO CADASTRO</p><h3 className="mt-1 text-lg font-bold text-[#062a63]">Serviços e Produtos identificados</h3></div><div className="flex flex-wrap gap-2">{verticals.map((item) => { const theme = item === 'Todas' ? null : verticalTheme(item); return <button key={item} type="button" onClick={() => setVertical(item)} style={vertical === item ? { backgroundColor: theme?.color ?? '#042558', borderColor: theme?.color ?? '#042558', color: theme?.foreground ?? '#fff' } : undefined} className={`cursor-pointer rounded-full border px-3 py-1.5 text-[9px] font-bold ${vertical === item ? '' : 'border-[#dce2ea] bg-white text-[#6d7973]'}`}>{item}</button> })}</div></div>
      <div className="mt-5 grid gap-3">{visibleServices.map((service) => <ServiceReview key={service.code} service={service} />)}</div>
    </section>
  </div>
}

function ServiceReview({ service }: { service: PortfolioService }) {
  const [open, setOpen] = useState(false)
  const theme = verticalTheme(service.vertical)
  return <article style={{ borderLeftColor: theme.color }} className="overflow-hidden rounded-2xl border border-l-4 border-[#dfe4ec]">
    <button type="button" onClick={() => setOpen((value) => !value)} className="flex w-full cursor-pointer items-center gap-4 border-0 bg-[#f9faf8] p-4 text-left"><span style={{ backgroundColor: theme.soft, color: theme.color }} className="rounded-lg px-2.5 py-1.5 text-[9px] font-extrabold">{service.code}</span><div className="min-w-0 flex-1"><strong className="block truncate text-[12px] text-[#26362f]">{service.name}</strong><span className="mt-1 block text-[9px] text-[#7b899e]">{theme.name}{service.role ? ` · ${service.role}` : ''}</span></div><span style={{ backgroundColor: theme.color, color: theme.foreground }} className="rounded-full px-2.5 py-1 text-[8px] font-bold">{service.products.length} Produtos</span><span className="text-[#698078]">{open ? '−' : '+'}</span></button>
    {open && <div className="border-t border-[#e5eae7] p-4"><p className="text-[10px] leading-5 text-[#66736d]">{service.description}</p>{service.notes && <p className="mt-2 rounded-lg bg-[#f5f7fb] p-3 text-[9px] leading-4 text-[#6c7b91]"><strong>Observação:</strong> {service.notes}</p>}<div className="mt-4 overflow-x-auto"><table className="w-full min-w-[850px] border-collapse text-left"><thead><tr className="bg-[#042558] text-white"><Th>Código</Th><Th>Produto</Th><Th>Relação</Th><Th>Dependência / Regra</Th><Th>Descrição</Th></tr></thead><tbody>{service.products.map((product) => <tr key={product.code} className="border-b border-[#e8ecf3] align-top last:border-0"><Td><strong>{product.code}</strong></Td><Td>{product.name}</Td><Td>{product.relation}</Td><Td>{product.dependency || '—'}</Td><Td>{product.description}</Td></tr>)}</tbody></table></div></div>}
  </article>
}

function Metric({ value, label, expected }: { value: number; label: string; expected?: number }) { const matches = expected === undefined || value === expected; return <div className="p-5 text-center"><strong className={`block text-2xl ${matches ? 'text-[#042558]' : 'text-[#a45b24]'}`}>{value}</strong><small className="mt-1 block text-[9px] text-[#7b899e]">{label}{expected ? ` · esperado ${expected}` : ''}</small></div> }
function Th({ children }: { children: React.ReactNode }) { return <th className="px-3 py-2.5 text-[8px] font-bold uppercase tracking-[.5px]">{children}</th> }
function Td({ children }: { children: React.ReactNode }) { return <td className="px-3 py-3 text-[9px] leading-4 text-[#66736d]">{children}</td> }
function ReadItem({ number, title, children }: { number: string; title: string; children: React.ReactNode }) { return <div className="grid grid-cols-[30px_1fr] gap-3"><span className="text-[10px] font-extrabold text-[#f3b700]">{number}</span><div><strong className="text-[11px]">{title}</strong><p className="mt-1 text-[10px] leading-5 text-[#a6bad3]">{children}</p></div></div> }
function PdfIcon() { return <svg viewBox="0 0 24 24" className="size-7 fill-none stroke-current stroke-[1.6]"><path d="M6 2h8l4 4v16H6V2Zm8 0v5h4M9 12h6M9 16h4" /></svg> }
function formatBytes(bytes: number) { return bytes < 1024 * 1024 ? `${Math.ceil(bytes / 1024)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB` }
