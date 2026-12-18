import '@tanstack/react-start/server-only'
import { createHash, timingSafeEqual } from 'node:crypto'
import type { PoolClient } from 'pg'
import type { z } from 'zod'
import { transaction } from './db.server'
import { currentUser } from './auth.server'
import { sourceSystemSchema, supportCreate, supportPermission } from './support.schemas'

const digest = (value: string) => createHash('sha256').update(value).digest()
const credentialPattern = /^[A-Za-z0-9._~-]{32,256}$/

export async function supportUser() {
  const user = await currentUser()
  return user?.permissions.includes(supportPermission) ? user : null
}

export function authenticateSupportSystem(header: string | null, config = process.env.SUPPORT_SYSTEM_CREDENTIALS) {
  const token = /^Bearer ([A-Za-z0-9._~-]{32,256})$/i.exec(header ?? '')?.[1]
  if (!token || !config) return null
  try {
    const parsed: unknown = JSON.parse(config)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null
    const credentials = Object.entries(parsed)
    if (credentials.some(([system, secret]) => !sourceSystemSchema.safeParse(system).success ||
      typeof secret !== 'string' || !credentialPattern.test(secret))) return null
    if (new Set(credentials.map(([, secret]) => secret)).size !== credentials.length) return null
    const hash = digest(token)
    let system: string | null = null
    for (const [name, secret] of credentials) {
      if (timingSafeEqual(hash, digest(secret as string))) system = name
    }
    return system
  } catch {
    return null
  }
}

export class SupportPayloadTooLarge extends Error {}

export async function readSupportPayload(request: Request) {
  const reader = request.body?.getReader()
  if (!reader) throw new Error('EMPTY_BODY')
  const decoder = new TextDecoder('utf-8', { fatal: true })
  let size = 0
  let json = ''
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > 64 * 1024) {
        await reader.cancel().catch(() => undefined)
        throw new SupportPayloadTooLarge()
      }
      json += decoder.decode(value, { stream: true })
    }
    return supportCreate.safeParse(JSON.parse(json + decoder.decode()))
  } finally {
    reader.releaseLock()
  }
}

export async function recordSupportEvent(client: PoolClient, id: string, actor: string | null,
  kind: 'created' | 'updated' | 'comment' | 'reply', changes: object = {}, body: string | null = null) {
  const data = JSON.stringify(changes)
  await client.query(
    'insert into support_ticket_events(ticket_id,actor_id,kind,body,changes) values($1,$2,$3,$4,$5::jsonb)',
    [id, actor, kind, body, data],
  )
  await client.query(
    "insert into audit_logs(actor_user_id,entity_type,entity_id,action,metadata) values($1,'support_ticket',$2,$3,$4::jsonb)",
    [actor, id, kind, data],
  )
}

export function createSupportTicket(system: string, key: string, input: z.infer<typeof supportCreate>) {
  const hash = digest(JSON.stringify(input)).toString('hex')
  return transaction(async client => {
    const inserted = (await client.query<{ id: string }>(`
      insert into support_tickets(source_system,request_key,request_hash,requester_name,requester_email,subject,description,type,priority,source_url,project_id,project_name,source_tab)
      values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
      on conflict(source_system,request_key) do nothing returning id
    `, [system, key, hash, input.requesterName, input.requesterEmail, input.subject, input.description,
      input.type, input.priority, input.sourceUrl ?? null, input.projectId ?? null, input.projectName ?? null, input.sourceTab ?? null])).rows[0]
    if (inserted) {
      await recordSupportEvent(client, inserted.id, null, 'created', { sourceSystem: system })
      return { kind: 'created' as const, id: inserted.id }
    }
    const existing = (await client.query<{ id: string; request_hash: string }>(
      'select id,request_hash from support_tickets where source_system=$1 and request_key=$2', [system, key],
    )).rows[0]
    return existing?.request_hash === hash
      ? { kind: 'replayed' as const, id: existing.id }
      : { kind: 'conflict' as const }
  })
}
