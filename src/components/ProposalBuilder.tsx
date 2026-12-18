import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useRouteContext } from '@tanstack/react-router'
import { catalog, money, newProposal, reusable, tags, templates, totals, type Block, type Proposal, type Tag, type Template, type Version } from '../lib/proposal-builder'
import './proposal-builder.css'

type Workspace = { active: string; proposals: Proposal[]; templates: Template[]; versions: Record<string, Version[]> }
const uid = () => crypto.randomUUID()
const dateToday = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' }).format(new Date())

export function ProposalBuilder({ back, opportunity }: {
  back: ReactNode
  opportunity: { id: string; company: string; contact: string }
}) {
  const { user } = useRouteContext({ from: '__root__' })
  const storageKey = `resulta:proposal-builder:v1:${user?.id}:${opportunity.id}`
  const [workspace, setWorkspace] = useState<Workspace>(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(storageKey) ?? 'null') as Workspace | null
      if (stored?.proposals.some(item => item.id === stored.active)) return stored
    } catch { /* Start with the sample. */ }
    const initial = createProposal()
    return { active: initial.id, proposals: [initial], templates: [], versions: {} }
  })
  const [past, setPast] = useState<Proposal[]>([])
  const [future, setFuture] = useState<Proposal[]>([])
  const [preview, setPreview] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const [inserting, setInserting] = useState(false)
  const [status, setStatus] = useState('Carregando…')
  const [tag, setTag] = useState<Tag>('cliente')
  const editor = useRef<HTMLDivElement>(null)
  const selection = useRef<Range | null>(null)
  const focused = useRef<HTMLDivElement | null>(null)
  const imageInput = useRef<HTMLInputElement>(null)
  const lastEdit = useRef<string | undefined>(undefined)

  function createProposal() {
    return {
      ...newProposal(uid(), dateToday()),
      name: `Proposta · ${opportunity.company}`,
      client: opportunity.company,
      contact: opportunity.contact,
      items: [],
    }
  }

  useEffect(() => {
    const save = () => {
      try { localStorage.setItem(storageKey, JSON.stringify(workspace)); setStatus('Salvo neste navegador') }
      catch { setStatus('Falha ao salvar neste navegador') }
    }
    save()
  }, [storageKey, workspace])

  const proposal = workspace.proposals.find(item => item.id === workspace.active)!
  const templateList = [...templates, ...workspace.templates]
  const result = totals(proposal)
  const versions = workspace.versions[proposal.id] ?? []
  const pages: Block[][] = [[]]
  for (const block of proposal.blocks) {
    if (block.type === 'break') pages.push([])
    else pages[pages.length - 1].push(block)
  }

  function replace(next: Proposal) {
    setWorkspace(current => current && ({ ...current, proposals: current.proposals.map(item => item.id === next.id ? next : item) }))
  }
  function update(patch: Partial<Proposal>, group?: string) {
    if (!group || lastEdit.current !== group) setPast(history => [...history.slice(-49), proposal])
    lastEdit.current = group
    setFuture([])
    replace({ ...proposal, ...patch })
  }
  function switchTo(id: string, copy?: Proposal) {
    setPast([]); setFuture([]); lastEdit.current = undefined
    focused.current = null; selection.current = null
    setWorkspace(current => current && ({ ...current, active: id, proposals: copy ? [...current.proposals, copy] : current.proposals }))
  }
  function undo(redo = false) {
    const history = redo ? future : past
    const next = history.at(-1)
    if (!next) return
    lastEdit.current = undefined
    if (redo) { setFuture(history.slice(0, -1)); setPast([...past, proposal]) }
    else { setPast(history.slice(0, -1)); setFuture([...future, proposal]) }
    replace(next)
  }
  function addBlock(block: Block) {
    setInserting(false)
    const id = focused.current?.dataset.block
    const blocks = [...proposal.blocks]
    const index = blocks.findIndex(item => item.id === id)
    blocks.splice(index < 0 ? blocks.length : index + 1, 0, block)
    update({ blocks })
  }
  function move(id: string, direction: number) {
    const blocks = [...proposal.blocks]
    const index = blocks.findIndex(item => item.id === id)
    if (index + direction < 0 || index + direction >= blocks.length) return
    const [block] = blocks.splice(index, 1)
    blocks.splice(index + direction, 0, block)
    update({ blocks })
  }
  function saveText(id: string, html: string) {
    update({ blocks: proposal.blocks.map(block => block.id === id && block.type === 'text' ? { ...block, html } : block) }, id)
  }
  function command(name: string, value?: string) {
    const target = focused.current
    if (!target?.isConnected || !selection.current || !target.contains(selection.current.commonAncestorContainer)) return
    target.focus()
    const active = window.getSelection()
    active?.removeAllRanges()
    active?.addRange(selection.current)
    document.execCommand(name, false, value)
  }
  function applyTemplate(id: string) {
    const template = templateList.find(item => item.id === id)
    if (!template || !window.confirm('Aplicar o template e substituir os blocos deste documento? Você pode desfazer a troca.')) return
    update({ template: structuredClone(template), blocks: structuredClone(template.blocks) })
  }
  function saveTemplate() {
    const name = window.prompt('Nome do template reutilizável')?.trim()
    if (!name) return
    const template = { ...structuredClone(proposal.template), id: uid(), name, blocks: structuredClone(proposal.blocks) }
    setWorkspace(current => current && ({ ...current, templates: [...current.templates, template], proposals: current.proposals.map(item => item.id === proposal.id ? { ...item, template } : item) }))
  }
  function saveVersion() {
    const version = { date: new Date().toISOString(), proposal: structuredClone(proposal) }
    setWorkspace(current => current && ({ ...current, versions: { ...current.versions, [proposal.id]: [...versions, version] } }))
  }
  function dynamic(key: Tag): ReactNode {
    const labels = { cliente: 'Cliente', cnpj: 'CNPJ', responsavel: 'Responsável', data_proposta: 'Data da proposta',
      valor_mensal: 'Valor mensal', valor_implantacao: 'Pagamento único', valor_total: 'Valor total',
      desconto: 'Desconto', prazo_contrato: 'Prazo contratual', forma_pagamento: 'Forma de pagamento' }
    const values = { cliente: proposal.client, cnpj: proposal.cnpj, responsavel: proposal.contact,
      data_proposta: proposal.date.split('-').reverse().join('/'), valor_mensal: money(result.monthly),
      valor_implantacao: money(result.once), valor_total: money(result.total), desconto: `${proposal.discount}%`,
      prazo_contrato: `${proposal.months} meses`, forma_pagamento: proposal.payment }
    if (key === 'servicos') return proposal.items.map(item => <section key={item.id}><strong>{item.name}</strong><p>{item.description}</p><p>{item.scope} · {item.lead}</p><p>{item.content}</p></section>)
    if (key === 'entregaveis') return <ul>{proposal.items.flatMap(item => item.deliverables.map((value, index) => <li key={`${item.id}-${index}`}>{value}</li>))}</ul>
    if (key === 'tabela_investimentos') return <>
      <table><thead><tr><th>Item</th><th>Cobrança</th><th>Preço base</th></tr></thead><tbody>
        {proposal.items.map(item => <tr key={item.id}><td>{item.name}</td><td>{item.billing === 'monthly' ? 'Mensal' : 'Única'}</td><td>{money(Math.round(item.price * 100))}</td></tr>)}
      </tbody></table>
      <p>Desconto: {proposal.discount}% · Mensal: {money(result.monthly)} · Único: {money(result.once)}</p>
      <p><strong>Total em {proposal.months} meses: {money(result.total)}</strong></p>
    </>
    return <p><strong>{labels[key]}:</strong> {values[key] || '—'}</p>
  }
  const fields = [['client', 'Cliente'], ['cnpj', 'CNPJ'], ['contact', 'Responsável'], ['date', 'Data da proposta'], ['payment', 'Forma de pagamento']] as const
  const toolbar = !preview && <nav className="pb-tools" aria-label="Formatação do documento">
    <div className="pb-format-group">
      {([['bold', 'Negrito', 'B'], ['italic', 'Itálico', 'I'], ['underline', 'Sublinhado', 'U']] as const).map(([action, label, glyph]) =>
        <button key={action} data-format={action} title={label} aria-label={label} onMouseDown={event => event.preventDefault()} onClick={() => command(action)}>{glyph}</button>)}
    </div>
    <select aria-label="Estilo do texto" value="" onChange={event => command('formatBlock', event.target.value)}>
      <option value="" disabled>Estilo</option><option value="p">Parágrafo</option><option value="h2">Título</option>
    </select>
    <select aria-label="Tipo de lista" value="" onChange={event => command(event.target.value)}>
      <option value="" disabled>Lista</option><option value="insertUnorderedList">Com marcadores</option><option value="insertOrderedList">Numerada</option>
    </select>
    <select aria-label="Alinhamento" value="" onChange={event => command(event.target.value)}>
      <option value="" disabled>Alinhar</option><option value="justifyLeft">Esquerda</option><option value="justifyCenter">Centro</option><option value="justifyRight">Direita</option>
    </select>
    <div className="pb-insert">
      <button aria-expanded={inserting} onClick={() => setInserting(!inserting)}>+ Inserir</button>
      {inserting && <div className="pb-insert-panel" onKeyDown={event => { if (event.key === 'Escape') setInserting(false) }}>
        <button onClick={() => addBlock({ id: uid(), type: 'text', html: '<p>Digite aqui</p>' })}>Texto</button>
        <button onClick={() => addBlock({ id: uid(), type: 'text', html: '<table><thead><tr><th>Coluna 1</th><th>Coluna 2</th></tr></thead><tbody><tr><td>Conteúdo</td><td>Conteúdo</td></tr></tbody></table>' })}>Tabela</button>
        <button onClick={() => imageInput.current?.click()}>Imagem</button>
        <button onClick={() => addBlock({ id: uid(), type: 'break' })}>Quebra de página</button>
        <label>Variável<select value={tag} onChange={event => setTag(event.target.value as Tag)}>
          {tags.map(key => <option key={key} value={key}>{`{${key}}`}</option>)}
        </select></label>
        <button onClick={() => addBlock({ id: uid(), type: 'variable', tag })}>Inserir variável</button>
      </div>}
    </div>
  </nav>
  return <div className="proposal-builder" onKeyDown={event => {
    if (!(event.ctrlKey || event.metaKey) || !['z', 'y'].includes(event.key.toLowerCase())) return
    if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return
    event.preventDefault(); undo(event.shiftKey || event.key.toLowerCase() === 'y')
  }}>
    <header className="pb-top">
      <div><input aria-label="Nome da proposta" value={proposal.name} onChange={event => update({ name: event.target.value }, 'name')} /><small role="status">{status} · Protótipo local</small></div>
      <select aria-label="Template" value={proposal.template.id} onChange={event => applyTemplate(event.target.value)}>
        {templateList.map(template => <option key={template.id} value={template.id}>{template.name}</option>)}
      </select>
      <button disabled={!past.length} onClick={() => undo()}>Desfazer</button>
      <button disabled={!future.length} onClick={() => undo(true)}>Refazer</button>
      <button aria-pressed={preview} onClick={() => setPreview(!preview)}>{preview ? 'Editar' : 'Visualizar'}</button>
      <button className="pb-primary" onClick={() => window.print()}>Exportar PDF</button>
      {back}
    </header>
      <input ref={imageInput} type="file" hidden accept="image/png,image/jpeg,image/webp,image/gif" onChange={event => {
        const file = event.target.files?.[0]
        event.target.value = ''
        if (!file) return
        if (file.size > 500_000 || !['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(file.type)) {
          window.alert('Escolha uma imagem PNG, JPEG, WebP ou GIF de até 500 KB.'); return
        }
        const reader = new FileReader()
        reader.onload = () => addBlock({ id: uid(), type: 'image', src: String(reader.result), alt: file.name })
        reader.readAsDataURL(file)
      }} />
    <div className="pb-layout">
      {!preview && !collapsed && <aside className="pb-sidebar">
        <div className="pb-sidebar-heading"><strong>Configuração</strong><button aria-label="Recolher configuração" onClick={() => setCollapsed(true)}>←</button></div>
        <details open><summary>Propostas locais</summary>
          <select aria-label="Abrir proposta local" value={proposal.id} onChange={event => switchTo(event.target.value)}>
            {workspace.proposals.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
          <div className="pb-actions"><button onClick={() => { const item = createProposal(); switchTo(item.id, item) }}>Nova</button>
            <button onClick={() => { const item = { ...structuredClone(proposal), id: uid(), name: `${proposal.name} (cópia)` }; switchTo(item.id, item) }}>Duplicar</button></div>
        </details>
        <details open><summary>Dados do cliente</summary>
          {fields.filter(([key]) => key !== 'payment').map(([key, label]) => <label key={key}>{label}<input type={key === 'date' ? 'date' : 'text'} value={proposal[key]} onChange={event => update({ [key]: event.target.value }, key)} /></label>)}
        </details>
        <details open><summary>Produtos e serviços · {proposal.items.length}</summary>
          {catalog.map(item => {
            const selected = proposal.items.find(entry => entry.id === item.id)
            return <section className="pb-service" key={item.id}>
              <label className="pb-check"><input type="checkbox" checked={!!selected} onChange={() => update({ items: selected ? proposal.items.filter(entry => entry.id !== item.id) : [...proposal.items, structuredClone(item)] })} /> {item.name}</label>
              <small>{item.category}</small>
              {selected && <><p>{selected.description}</p><label>Preço base (R$)<input type="number" min="0" step="0.01" value={selected.price} onChange={event => update({ items: proposal.items.map(entry => entry.id === item.id ? { ...entry, price: Math.max(0, event.target.valueAsNumber || 0) } : entry) }, `price-${item.id}`)} /></label>
                <label>Cobrança<select value={selected.billing} onChange={event => update({ items: proposal.items.map(entry => entry.id === item.id ? { ...entry, billing: event.target.value === 'monthly' ? 'monthly' : 'once' } : entry) })}><option value="once">Única</option><option value="monthly">Mensal</option></select></label></>}
            </section>
          })}
        </details>
        <details><summary>Investimento e condições</summary>
          <label>Desconto (%)<input type="number" min="0" max="100" value={proposal.discount} onChange={event => update({ discount: Math.min(100, Math.max(0, event.target.valueAsNumber || 0)) }, 'discount')} /></label>
          <label>Prazo contratual (meses)<input type="number" min="1" value={proposal.months} onChange={event => update({ months: Math.max(1, Math.trunc(event.target.valueAsNumber || 1)) }, 'months')} /></label>
          <label>Forma de pagamento<input value={proposal.payment} onChange={event => update({ payment: event.target.value }, 'payment')} /></label>
          <p>Mensal {money(result.monthly)}<br />Único {money(result.once)}<br /><strong>Total {money(result.total)}</strong></p>
        </details>
        <details><summary>Blocos opcionais</summary>
          {reusable.map(item => <label className="pb-check" key={item.id}><input type="checkbox" checked={proposal.optional.includes(item.id)} onChange={() => update({ optional: proposal.optional.includes(item.id) ? proposal.optional.filter(id => id !== item.id) : [...proposal.optional, item.id] })} /> {item.label}</label>)}
        </details>
        <details><summary>Template e versões</summary>
          <label>Cabeçalho<input value={proposal.template.header} onChange={event => update({ template: { ...proposal.template, header: event.target.value } }, 'header')} /></label>
          <label>Rodapé<input value={proposal.template.footer} onChange={event => update({ template: { ...proposal.template, footer: event.target.value } }, 'footer')} /></label>
          <div className="pb-actions"><button onClick={saveTemplate}>Salvar como template</button><button onClick={saveVersion}>Criar versão</button></div>
          {versions.map((version, index) => <button key={index} onClick={() => update(structuredClone(version.proposal))}>Restaurar versão {index + 1} · {new Date(version.date).toLocaleString('pt-BR')}</button>)}
        </details>
      </aside>}
      <div className="pb-document">
      {!preview && collapsed && <button className="pb-expand" onClick={() => setCollapsed(false)}>Abrir configuração →</button>}
      {toolbar}
      <div className="pb-canvas" ref={editor} onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) lastEdit.current = undefined
      }}>
        {pages.map((blocks, index) => {
          const pageBreak = proposal.blocks.filter(block => block.type === 'break')[index - 1]
          return <article className="pb-page" key={pageBreak?.id ?? 'first'}>
            <header className="pb-page-header">{proposal.template.header}</header>
            {!preview && pageBreak && <button className="pb-block-actions" onClick={() => update({ blocks: proposal.blocks.filter(item => item.id !== pageBreak.id) })}>Remover quebra anterior</button>}
            <div className="pb-page-content">
              {blocks.map(block => <div className="pb-block" key={block.id}>
                {!preview && <div className="pb-block-actions">
                  <button aria-label="Mover bloco para cima" onClick={() => move(block.id, -1)}>↑</button>
                  <button aria-label="Mover bloco para baixo" onClick={() => move(block.id, 1)}>↓</button>
                  <button aria-label="Remover bloco" onClick={() => update({ blocks: proposal.blocks.filter(item => item.id !== block.id) })}>×</button>
                </div>}
                {block.type === 'text' && <RichBlock block={block} preview={preview} save={html => saveText(block.id, html)} remember={target => {
                  focused.current = target
                  const active = window.getSelection()
                  if (active?.rangeCount && target.contains(active.getRangeAt(0).commonAncestorContainer)) selection.current = active.getRangeAt(0).cloneRange()
                }} />}
                {block.type === 'image' && <img src={block.src} alt={block.alt} />}
                {block.type === 'variable' && <div className="pb-variable">{!preview && <span className="pb-tag">{`{${block.tag}}`}</span>}{dynamic(block.tag)}</div>}
              </div>)}
              {index === pages.length - 1 && reusable.filter(item => proposal.optional.includes(item.id)).map(item => <section key={item.id}><h2>{item.label}</h2><p>{item.text}</p></section>)}
            </div>
            <footer>{proposal.template.footer}<span>{index + 1} / {pages.length}</span></footer>
          </article>
        })}
      </div>
      </div>
    </div>
  </div>
}

function RichBlock({ block, preview, save, remember }: {
  block: Extract<Block, { type: 'text' }>; preview: boolean; save: (html: string) => void; remember: (element: HTMLDivElement) => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => { if (ref.current && ref.current.innerHTML !== block.html) ref.current.innerHTML = block.html }, [block.html])
  return <div ref={ref} data-block={block.id} contentEditable={!preview} suppressContentEditableWarning
    aria-label={preview ? undefined : 'Bloco de texto'} role={preview ? undefined : 'textbox'} aria-multiline={preview ? undefined : true}
    onFocus={event => remember(event.currentTarget)} onSelect={event => remember(event.currentTarget)}
    onDrop={event => event.preventDefault()}
    onPaste={event => { event.preventDefault(); document.execCommand('insertText', false, event.clipboardData.getData('text/plain')) }}
    onInput={event => { save(event.currentTarget.innerHTML); remember(event.currentTarget) }} />
}
