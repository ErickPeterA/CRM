import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
import { afterEach, expect, it, vi } from 'vitest'
import { detectSupportImage, imageLimit, readSupportImage, saveSupportImage } from './support-attachments.server'
import { supportUser, SupportPayloadTooLarge } from './support.server'

const { db, session } = vi.hoisted(() => ({ db: vi.fn(), session: vi.fn() }))
vi.mock('./db.server', () => ({
  transaction: (work: (client: { query: typeof db }) => unknown) => work({ query: db }),
  query: db,
}))
vi.mock('./auth.server', () => ({ currentUser: session }))
const png = Buffer.from('89504e470d0a1a0a0000000d4948445200000001000000010804000000b51c0c020000000b4944415478da6364f80f00010501012718e3660000000049454e44ae426082', 'hex')
const ticket = '123e4567-e89b-42d3-a456-426614174000'
const request = (blob: Blob, name = 'imagem.png') => {
  const form = new FormData()
  form.append('file', blob, name)
  return new Request('http://localhost', { method: 'POST', body: form })
}

afterEach(() => { vi.unstubAllEnvs(); db.mockReset(); session.mockReset() })

it('valida os bytes em vez da extensão ou do Content-Type declarado', async () => {
  const result = await readSupportImage(request(new Blob([png], { type: 'text/plain' }), 'imagem.jpg'))
  expect(result).toMatchObject({ mediaType: 'image/png' })
  expect(detectSupportImage(png.subarray(0, 32))).toBeNull()
  expect(await readSupportImage(request(new Blob(['<html>'], { type: 'image/png' })))).toMatchObject({ status: 415 })
  await expect(readSupportImage(request(new Blob([new Uint8Array(imageLimit + 1)])))).rejects.toBeInstanceOf(SupportPayloadTooLarge)
})

it('exige permissão explícita para leitura', async () => {
  session.mockResolvedValueOnce({ permissions: ['admin.manage'] }).mockResolvedValueOnce({ permissions: ['module.suporte'] })
  expect(await supportUser()).toBeNull()
  expect(await supportUser()).toMatchObject({ permissions: ['module.suporte'] })
})

it('bloqueia outro sistema e devolve o mesmo ID ao repetir a mesma imagem', async () => {
  const image = { bytes: png, mediaType: 'image/png', name: 'imagem.png' }
  db.mockResolvedValueOnce({ rowCount: 0 })
  expect(await saveSupportImage(ticket, 'jornada', image)).toEqual({ kind: 'missing' })
  expect(db.mock.calls[0][1]).toEqual([ticket, 'jornada'])
  const hash = createHash('sha256').update(png).digest('hex')
  db.mockResolvedValueOnce({ rowCount: 1 }).mockResolvedValueOnce({ rows: [{ id: 'image-1', content_sha256: hash }] })
  expect(await saveSupportImage(ticket, 'drefinance', image)).toEqual({ kind: 'replayed', id: 'image-1' })
  db.mockResolvedValueOnce({ rowCount: 1 }).mockResolvedValueOnce({ rows: [{ id: 'image-1', content_sha256: 'other' }] })
  expect(await saveSupportImage(ticket, 'drefinance', image)).toEqual({ kind: 'conflict' })
})

it('grava os bytes no diretório configurado e manda apenas metadados ao banco', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'resulta-attachments-test-'))
  try {
    vi.stubEnv('SUPPORT_ATTACHMENTS_DIR', dir)
    db.mockResolvedValueOnce({ rowCount: 1 }).mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [{ id: 'image-1' }] }).mockResolvedValue({})
    expect(await saveSupportImage(ticket, 'drefinance', { bytes: png, mediaType: 'image/png', name: 'imagem.png' }))
      .toEqual({ kind: 'created', id: 'image-1' })
    expect(await readFile(join(dir, `${ticket}.image`))).toEqual(png)
    expect(db.mock.calls[2][1]).toEqual([ticket, 'imagem.png', 'image/png', png.length, `${ticket}.image`, expect.any(String)])
  } finally { await rm(dir, { recursive: true, force: true }) }
})
