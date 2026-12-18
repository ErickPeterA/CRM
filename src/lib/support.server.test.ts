import { beforeEach, describe, expect, it, vi } from 'vitest'
import { authenticateSupportSystem, createSupportTicket, readSupportPayload, SupportPayloadTooLarge } from './support.server'
import { supportCreate } from './support.schemas'

const { db } = vi.hoisted(() => ({ db: vi.fn() }))
vi.mock('./db.server', () => ({
  transaction: (work: (client: { query: typeof db }) => unknown) => work({ query: db }),
}))
const token = 'a'.repeat(40)
const config = JSON.stringify({ drefinance: token, jornada: 'b'.repeat(40) })
const payload = { requesterName: 'Cláudia Silva', requesterEmail: 'CLAUDIA@example.org',
  subject: 'Relatório indisponível', description: 'O relatório não abriu.', type: 'problem' }

beforeEach(() => db.mockReset())

describe('entrada de chamados', () => {
  it('associa o token ao sistema e rejeita token inválido ou repetido na configuração', () => {
    expect(authenticateSupportSystem(`Bearer ${token}`, config)).toBe('drefinance')
    expect(authenticateSupportSystem(`Bearer ${'c'.repeat(40)}`, config)).toBeNull()
    expect(authenticateSupportSystem(`Bearer ${token}`, JSON.stringify({ drefinance: token, jornada: token }))).toBeNull()
    expect(authenticateSupportSystem(null, config)).toBeNull()
  })

  it('rejeita origem declarada no corpo e URL com esquema ou credenciais indevidos', () => {
    expect(supportCreate.safeParse({ ...payload, sourceSystem: 'jornada' }).success).toBe(false)
    expect(supportCreate.safeParse({ ...payload, sourceUrl: 'javascript:alert(1)' }).success).toBe(false)
    expect(supportCreate.safeParse({ ...payload, sourceUrl: 'https://user:secret@example.org' }).success).toBe(false)
    expect(supportCreate.parse(payload)).toMatchObject({ requesterEmail: 'claudia@example.org', priority: 'normal' })
  })

  it('limita o tamanho real recebido', async () => {
    const request = new Request('https://example.org', { method: 'POST', body: 'a'.repeat(65537) })
    await expect(readSupportPayload(request)).rejects.toBeInstanceOf(SupportPayloadTooLarge)
  })

  it('cria e audita uma única vez, reaproveita o ID e rejeita a mesma chave com dados diferentes', async () => {
    const input = supportCreate.parse(payload)
    db.mockResolvedValueOnce({ rows: [{ id: 'ticket-1' }] }).mockResolvedValue({ rows: [] })
    expect(await createSupportTicket('drefinance', 'key', input)).toEqual({ kind: 'created', id: 'ticket-1' })
    const signature = db.mock.calls[0][1][2]
    expect(db.mock.calls[0][1][0]).toBe('drefinance')
    expect(db.mock.calls[1][0]).toContain('support_ticket_events')
    expect(db.mock.calls[2][0]).toContain('audit_logs')
    db.mockClear()
    db.mockResolvedValueOnce({ rows: [] }).mockResolvedValueOnce({ rows: [{ id: 'ticket-1', request_hash: signature }] })
    expect(await createSupportTicket('drefinance', 'key', input)).toEqual({ kind: 'replayed', id: 'ticket-1' })
    expect(db).toHaveBeenCalledTimes(2)
    db.mockResolvedValueOnce({ rows: [] }).mockResolvedValueOnce({ rows: [{ id: 'ticket-1', request_hash: signature }] })
    expect(await createSupportTicket('drefinance', 'key', { ...input, subject: 'Outro assunto' })).toEqual({ kind: 'conflict' })
  })
})
