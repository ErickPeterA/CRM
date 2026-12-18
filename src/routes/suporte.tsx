import { createFileRoute, Link, redirect, useRouter } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { useState, type FormEvent } from 'react'
import { z } from 'zod'
import { addSupportMessage, getSupportTicket, listSupportTickets, updateSupportTicket } from '../lib/support.functions'
import { supportFilters, supportPermission, supportPriorities, supportStatuses, supportTypes } from '../lib/support.schemas'

export const Route = createFileRoute('/suporte')({
  validateSearch: supportFilters.partial().extend({ ticket: z.uuid().optional() }),
  beforeLoad: ({ context }) => {
    if (!context.user) throw redirect({ to: '/login' })
    if (!context.user.permissions.includes(supportPermission)) throw redirect({ to: '/' })
  },
  loaderDeps: ({ search }) => search,
  loader: async ({ deps }) => {
    if (deps.ticket) return { detail: await getSupportTicket({ data: deps.ticket }), queue: null }
    return { detail: null, queue: await listSupportTickets({ data: { ...deps, page: deps.page ?? 1 } }) }
  },
  component: SupportPage,
})

const field = 'rounded-[10px] border border-[#d8e0ea] bg-white px-3 py-2 text-sm text-[#172033]'
const button = 'rounded-[10px] border border-[#d8e0ea] bg-white px-4 py-2 text-xs font-bold text-[#042558] no-underline'
const primary = 'rounded-[10px] bg-[#042558] px-4 py-2 text-xs font-bold text-white disabled:opacity-50'
const panel = 'rounded-[18px] border border-[#dfe4ec] bg-white p-5'
const formatDate = (value: string) => new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Sao_Paulo' }).format(new Date(value))

function SupportPage() {
  const { detail, queue } = Route.useLoaderData()
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  const { ticket: ticketId, ...filters } = search
  const page = filters.page ?? 1
  return <main className="min-h-screen bg-[#f4f6fa] text-[#172033]">
    <header className="border-b border-[#dfe4ec] bg-white px-6 py-5">
      <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-4">
        <div><p className="text-[10px] font-bold tracking-widest text-[#62738a]">RESULTA · EQUIPE DEV</p><h1 className="text-3xl font-bold text-[#062a63]">Suporte / Chamados</h1></div>
        <div className="flex flex-wrap gap-2">
          {ticketId && <Link to="/suporte" search={filters} className={button}>← Voltar à fila</Link>}
          <Link to="/" className={button}>Trocar de módulo</Link>
        </div>
      </div>
    </header>
    <div className="mx-auto grid max-w-[1320px] gap-4 p-6">
      {detail && (detail.ticket ? <TicketDetail key={detail.ticket.id} detail={detail} /> : <p className={panel}>Chamado não encontrado.</p>)}
      {queue && <>
        <form className={`${panel} flex flex-wrap items-end gap-3`} onSubmit={event => {
          event.preventDefault()
          const form = new FormData(event.currentTarget)
          const next = supportFilters.safeParse(Object.fromEntries([...form].filter(([, value]) => value !== '')))
          if (next.success) void navigate({ search: next.data })
        }} key={JSON.stringify([filters.system, filters.status, filters.priority])}>
          <label className="grid gap-1 text-xs font-bold">Sistema<select name="system" defaultValue={filters.system} className={field}><option value="">Todos</option>{queue.systems.map(system => <option key={system}>{system}</option>)}</select></label>
          <label className="grid gap-1 text-xs font-bold">Status<select name="status" defaultValue={filters.status} className={field}><option value="">Todos</option><Options entries={supportStatuses} /></select></label>
          <label className="grid gap-1 text-xs font-bold">Prioridade<select name="priority" defaultValue={filters.priority} className={field}><option value="">Todas</option><Options entries={supportPriorities} /></select></label>
          <button className={primary}>Filtrar</button>
          <Link to="/suporte" search={{}} className={button}>Limpar</Link>
        </form>
        <section className="overflow-x-auto rounded-[18px] border border-[#dfe4ec] bg-white">
          <table><caption className="p-4 text-left text-xs text-[#62738a]">Fila em ordem de chegada</caption>
            <thead><tr>{['Chamado', 'Sistema', 'Status', 'Prioridade', 'Responsável', 'Recebido em'].map(title => <th key={title}>{title}</th>)}</tr></thead>
            <tbody>{queue.tickets.map(ticket => <tr key={ticket.id}>
              <td><Link to="/suporte" search={{ ...filters, ticket: ticket.id }}>{ticket.subject}</Link><small className="block text-[#62738a]">{ticket.requester_name}</small></td>
              <td>{ticket.source_system}</td><td>{supportStatuses[ticket.status]}</td><td>{supportPriorities[ticket.priority]}</td>
              <td>{ticket.assignee ?? 'Sem responsável'}</td><td>{formatDate(ticket.created_at)}</td>
            </tr>)}</tbody>
          </table>
          {!queue.tickets.length && <p className="p-6 text-sm text-[#62738a]">Nenhum chamado com esses filtros.</p>}
        </section>
        <nav aria-label="Páginas da fila" className="flex items-center gap-3 text-xs">
          {page > 1 && <Link to="/suporte" search={{ ...filters, page: page - 1 }} className={button}>Anterior</Link>}
          <span>Página {page}</span>
          {queue.hasNext && <Link to="/suporte" search={{ ...filters, page: page + 1 }} className={button}>Próxima</Link>}
        </nav>
      </>}
    </div>
  </main>
}

function Options({ entries }: { entries: Record<string, string> }) {
  return Object.entries(entries).map(([value, label]) => <option key={value} value={value}>{label}</option>)
}

type Detail = Awaited<ReturnType<typeof getSupportTicket>>
function TicketDetail({ detail }: { detail: Detail }) {
  const { ticket, history, assignees, attachment } = detail
  const update = useServerFn(updateSupportTicket)
  const add = useServerFn(addSupportMessage)
  const router = useRouter()
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState('')
  if (!ticket) return null
  const imagePath = `/api/internal/support/tickets/${ticket.id}/attachment`

  async function submit(event: FormEvent<HTMLFormElement>, action: 'update' | 'message') {
    event.preventDefault()
    if (!ticket || pending) return
    const form = event.currentTarget
    const data = new FormData(form)
    setPending(true)
    setMessage('')
    try {
      if (action === 'update') await update({ data: { id: ticket.id, status: data.get('status') as keyof typeof supportStatuses, assignedTo: String(data.get('assignedTo') || '') || null } })
      else {
        await add({ data: { id: ticket.id, kind: data.get('kind') === 'reply' ? 'reply' : 'comment', body: String(data.get('body') ?? '') } })
        form.reset()
      }
      await router.invalidate()
      setMessage('Alteração registrada.')
    } catch {
      setMessage('Não foi possível registrar a alteração. Atualize a página e tente novamente.')
    } finally { setPending(false) }
  }

  return <>
    <section className={panel}>
      <p className="text-xs font-semibold text-[#62738a]">{ticket.source_system} · {supportTypes[ticket.type]} · {supportPriorities[ticket.priority]}</p>
      <h2 className="mt-2 break-words text-2xl font-bold text-[#062a63]">{ticket.subject}</h2>
      <p className="mt-2 break-words text-sm">{ticket.requester_name} · {ticket.requester_email}</p>
      <dl className="mt-4 grid gap-3 rounded-xl bg-[#f4f6fa] p-4 text-sm sm:grid-cols-3">
        <div><dt className="text-xs font-bold text-[#62738a]">Sistema de origem</dt><dd>{ticket.source_system}</dd></div>
        <div><dt className="text-xs font-bold text-[#62738a]">Projeto / empresa</dt><dd className="break-words">{ticket.project_name ?? ticket.project_id ?? 'Não informado'}</dd>
          {ticket.project_name && ticket.project_id && <dd className="break-all text-xs text-[#62738a]">ID {ticket.project_id}</dd>}</div>
        <div><dt className="text-xs font-bold text-[#62738a]">Aba / página</dt><dd className="break-words">{ticket.source_tab ?? 'Não informada'}</dd></div>
      </dl>
      <p className="mt-1 break-all text-xs text-[#62738a]">ID {ticket.id} · Criado em {formatDate(ticket.created_at)} · Atualizado em {formatDate(ticket.updated_at)}</p>
      {ticket.source_url && <a className="mt-3 inline-block text-xs font-bold text-[#042558]" href={ticket.source_url} target="_blank" rel="noopener noreferrer">Abrir URL de origem ↗</a>}
      <h3 className="mt-4 text-sm font-bold text-[#062a63]">Descrição</h3>
      <p className="mt-1 whitespace-pre-wrap break-words text-sm">{ticket.description}</p>
      {attachment && <section className="mt-4 border-t border-[#e1e4ed] pt-4">
        <h3 className="text-sm font-bold text-[#062a63]">Imagem anexada</h3>
        <p className="mt-1 break-words text-xs text-[#62738a]">{attachment.original_name}</p>
        <a href={imagePath} target="_blank" rel="noopener noreferrer" className="mt-2 block w-fit">
          <img src={imagePath} loading="lazy" alt="Imagem anexada ao chamado" className="max-h-64 max-w-full rounded-xl border border-[#d8e0ea] object-contain" />
        </a>
        <div className="mt-3 flex flex-wrap gap-2">
          <a href={imagePath} target="_blank" rel="noopener noreferrer" className={button}>Visualizar imagem</a>
          <a href={`${imagePath}?download=1`} className={button}>Baixar imagem</a>
        </div>
      </section>}
    </section>
    <form className={`${panel} flex flex-wrap items-end gap-3`} onSubmit={event => void submit(event, 'update')} key={ticket.updated_at}>
      <label className="grid gap-1 text-xs font-bold">Status<select name="status" defaultValue={ticket.status} className={field}><Options entries={supportStatuses} /></select></label>
      <label className="grid gap-1 text-xs font-bold">Responsável<select name="assignedTo" defaultValue={ticket.assigned_to ?? ''} className={field}>
        <option value="">Sem responsável</option>
        {ticket.assigned_to && !assignees.some(user => user.id === ticket.assigned_to) && <option value={ticket.assigned_to}>{ticket.assignee ?? 'Responsável atual'} (indisponível)</option>}
        {assignees.map(user => <option value={user.id} key={user.id}>{user.name}</option>)}
      </select></label>
      <button className={primary} disabled={pending}>Salvar atendimento</button>
    </form>
    {message && <p role="status" className="text-sm text-[#425570]">{message}</p>}
    <section className={panel}><h2 className="text-lg font-bold text-[#062a63]">Histórico</h2>
      <ol className="mt-3 divide-y divide-[#e1e4ed]">
        {history.map(event => <li key={event.id} className="py-3 text-sm">
          <p className="font-bold">{({ created: 'Chamado recebido', updated: 'Atendimento atualizado', comment: 'Comentário interno', reply: 'Resposta registrada' })[event.kind]}</p>
          <p className="text-xs text-[#62738a]">{event.actor ?? (event.kind === 'created' ? ticket.source_system : 'Usuário indisponível')} · {formatDate(event.created_at)}</p>
          {event.body && <p className="mt-2 whitespace-pre-wrap break-words">{event.body}</p>}
          {event.changes.previousStatus && event.changes.status && event.changes.previousStatus !== event.changes.status && <p>{supportStatuses[event.changes.previousStatus]} → {supportStatuses[event.changes.status]}</p>}
          {event.changes.previousAssignee !== event.changes.assignee && <p>Responsável: {event.changes.previousAssignee ?? 'Sem responsável'} → {event.changes.assignee ?? 'Sem responsável'}</p>}
        </li>)}
      </ol>
      <form className="mt-4 grid gap-3 border-t border-[#e1e4ed] pt-4" onSubmit={event => void submit(event, 'message')}>
        <label className="grid gap-1 text-xs font-bold">Tipo de registro<select className={`${field} w-fit`} name="kind"><option value="comment">Comentário interno</option><option value="reply">Resposta registrada no chamado</option></select></label>
        <label className="grid gap-1 text-xs font-bold">Mensagem<textarea name="body" rows={4} required maxLength={10000} className={field} /></label>
        <button className={`${primary} justify-self-start`} disabled={pending}>Registrar mensagem</button>
      </form>
    </section>
  </>
}
