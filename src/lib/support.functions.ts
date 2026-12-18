import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { query, transaction } from './db.server'
import { recordSupportEvent, supportUser } from './support.server'
import { supportFilters, supportMessage, supportPermission, supportUpdate, type supportPriorities, type supportStatuses, type supportTypes } from './support.schemas'

type Ticket = {
  id: string; source_system: string; requester_name: string; requester_email: string
  subject: string; description: string; type: keyof typeof supportTypes
  priority: keyof typeof supportPriorities; status: keyof typeof supportStatuses
  assigned_to: string | null; assignee: string | null; source_url: string | null
  project_id: string | null; project_name: string | null; source_tab: string | null
  created_at: string; updated_at: string
}
type Event = { id: string; kind: 'created' | 'updated' | 'comment' | 'reply'; body: string | null
  actor: string | null; created_at: string; changes: { previousStatus?: Ticket['status']; status?: Ticket['status']; previousAssignee?: string | null; assignee?: string | null } }

async function requireSupport() {
  const user = await supportUser()
  if (!user) throw new Error('PERMISSION_DENIED')
  return user
}

const devAccess = `u.status='active' and u.deactivated_at is null and exists (
  select 1 from permissions p where p.code=$1 and (
    exists (select 1 from user_permissions up where up.permission_id=p.id and up.user_id=u.id)
    or exists (select 1 from user_roles ur join role_permissions rp on rp.role_id=ur.role_id where ur.user_id=u.id and rp.permission_id=p.id)
  )
)`
const ticketColumns = 't.id,t.source_system,t.requester_name,t.requester_email,t.subject,t.description,t.type,t.priority,t.status,t.assigned_to,u.name as assignee,t.source_url,t.project_id,t.project_name,t.source_tab,t.created_at::text,t.updated_at::text'

export const listSupportTickets = createServerFn({ method: 'GET' }).validator(supportFilters).handler(async ({ data }) => {
  await requireSupport()
  const [tickets, systems] = await Promise.all([
    query<Omit<Ticket, 'description' | 'requester_email' | 'source_url' | 'project_id' | 'project_name' | 'source_tab'>>(`
      select t.id,t.source_system,t.requester_name,t.subject,t.type,t.priority,t.status,t.assigned_to,u.name as assignee,t.created_at::text,t.updated_at::text
      from support_tickets t left join users u on u.id=t.assigned_to
      where ($1::text is null or t.source_system=$1) and ($2::text is null or t.status=$2)
        and ($3::text is null or t.priority=$3)
      order by t.created_at,t.id limit 51 offset $4
    `, [data.system ?? null, data.status ?? null, data.priority ?? null, (data.page - 1) * 50]),
    query<{ source_system: string }>('select distinct source_system from support_tickets order by source_system'),
  ])
  return { tickets: tickets.rows.slice(0, 50), hasNext: tickets.rows.length > 50, systems: systems.rows.map(row => row.source_system) }
})

export const getSupportTicket = createServerFn({ method: 'GET' }).validator(z.uuid()).handler(async ({ data }) => {
  await requireSupport()
  const [ticket, history, assignees, attachment] = await Promise.all([
    query<Ticket>(`select ${ticketColumns} from support_tickets t left join users u on u.id=t.assigned_to where t.id=$1`, [data]),
    query<Event>(`select e.id::text,e.kind,e.body,e.changes,e.created_at::text,u.name as actor
      from support_ticket_events e left join users u on u.id=e.actor_id where e.ticket_id=$1 order by e.id`, [data]),
    query<{ id: string; name: string }>(`select u.id,u.name from users u where ${devAccess} order by u.name,u.id`, [supportPermission]),
    query<{ original_name: string }>('select original_name from support_ticket_attachments where ticket_id=$1 and content_sha256 is not null', [data]),
  ])
  return { ticket: ticket.rows[0] ?? null, history: history.rows, assignees: assignees.rows, attachment: attachment.rows[0] ?? null }
})

export const updateSupportTicket = createServerFn({ method: 'POST' }).validator(supportUpdate).handler(async ({ data }) => {
  const actor = await requireSupport()
  await transaction(async client => {
    const previous = (await client.query<Pick<Ticket, 'status' | 'assigned_to' | 'assignee'>>(`
      select t.status,t.assigned_to,u.name as assignee from support_tickets t left join users u on u.id=t.assigned_to
      where t.id=$1 for update of t`, [data.id])).rows[0]
    if (!previous) throw new Error('NOT_FOUND')
    if (previous.status === data.status && previous.assigned_to === data.assignedTo) return
    let assignee = previous.assignee
    if (data.assignedTo !== previous.assigned_to) {
      const candidate = data.assignedTo ? (await client.query<{ name: string }>(
        `select u.name from users u where ${devAccess} and u.id=$2`, [supportPermission, data.assignedTo],
      )).rows[0] : null
      if (data.assignedTo && !candidate) throw new Error('INVALID_ASSIGNEE')
      assignee = candidate?.name ?? null
    }
    await client.query('update support_tickets set status=$2,assigned_to=$3,updated_at=now() where id=$1', [data.id, data.status, data.assignedTo])
    await recordSupportEvent(client, data.id, actor.id, 'updated', {
      previousStatus: previous.status, status: data.status, previousAssignee: previous.assignee, assignee,
      previousAssigneeId: previous.assigned_to, assigneeId: data.assignedTo,
    })
  })
})

export const addSupportMessage = createServerFn({ method: 'POST' }).validator(supportMessage).handler(async ({ data }) => {
  const actor = await requireSupport()
  await transaction(async client => {
    const changed = await client.query('update support_tickets set updated_at=now() where id=$1', [data.id])
    if (!changed.rowCount) throw new Error('NOT_FOUND')
    await recordSupportEvent(client, data.id, actor.id, data.kind, {}, data.body)
  })
})
