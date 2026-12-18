import '@tanstack/react-start/server-only'
import { createHash, randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { isAbsolute, join } from 'node:path'
import { query, transaction } from './db.server'
import { recordSupportEvent, SupportPayloadTooLarge } from './support.server'

export const imageLimit = 5 * 1024 * 1024
const multipartLimit = imageLimit + 16 * 1024
const pngSignature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])

export function detectSupportImage(bytes: Buffer) {
  if (bytes.length >= 45 && bytes.subarray(0, 8).equals(pngSignature)
      && bytes.readUInt32BE(8) === 13 && bytes.toString('ascii', 12, 16) === 'IHDR'
      && bytes.readUInt32BE(16) > 0 && bytes.readUInt32BE(20) > 0
      && bytes.toString('ascii', bytes.length - 8, bytes.length - 4) === 'IEND') return 'image/png'
  if (bytes.length >= 12 && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255
      && bytes[bytes.length - 2] === 255 && bytes[bytes.length - 1] === 217) return 'image/jpeg'
  if (bytes.length >= 20 && bytes.toString('ascii', 0, 4) === 'RIFF'
      && bytes.readUInt32LE(4) === bytes.length - 8 && bytes.toString('ascii', 8, 12) === 'WEBP'
      && ['VP8 ', 'VP8L', 'VP8X'].includes(bytes.toString('ascii', 12, 16))
      && bytes.readUInt32LE(16) <= bytes.length - 20) return 'image/webp'
  return null
}

export async function readSupportImage(request: Request) {
  const contentType = request.headers.get('content-type') ?? ''
  if (!/^multipart\/form-data\s*;/i.test(contentType)) return { error: 'expected_multipart', status: 415 } as const
  const reader = request.body?.getReader()
  if (!reader) return { error: 'invalid_multipart', status: 400 } as const
  const chunks: Uint8Array[] = []
  let size = 0
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > multipartLimit) {
        await reader.cancel().catch(() => undefined)
        throw new SupportPayloadTooLarge()
      }
      chunks.push(value)
    }
  } finally { reader.releaseLock() }
  const form = await new Response(Buffer.concat(chunks), { headers: { 'content-type': contentType } }).formData().catch(() => null)
  const entries = form ? [...form.entries()] : []
  const file = entries[0]?.[1]
  if (entries.length !== 1 || entries[0][0] !== 'file' || !file || typeof file === 'string' || !file.size) {
    return { error: 'expected_one_file', status: 400 } as const
  }
  if (file.size > imageLimit) throw new SupportPayloadTooLarge()
  const bytes = Buffer.from(await file.arrayBuffer())
  const mediaType = detectSupportImage(bytes)
  if (!mediaType) return { error: 'unsupported_image', status: 415 } as const
  const basename = file.name.split(/[\\/]/).pop() ?? ''
  const name = [...basename].filter(char => char.charCodeAt(0) >= 32 && char.charCodeAt(0) !== 127).join('').trim().slice(0, 180) || 'imagem'
  return { bytes, mediaType, name }
}

function storagePath(key: string) {
  const root = process.env.SUPPORT_ATTACHMENTS_DIR
  if (!root || !isAbsolute(root)) throw new Error('SUPPORT_ATTACHMENTS_DIR_NOT_CONFIGURED')
  if (!/^[a-f0-9-]{36}\.image$/.test(key)) throw new Error('INVALID_ATTACHMENT_KEY')
  return { root, path: join(root, key) }
}

type Image = { bytes: Buffer; mediaType: string; name: string }

export async function saveSupportImage(ticketId: string, system: string, image: Image) {
  const hash = createHash('sha256').update(image.bytes).digest('hex')
  return transaction(async client => {
    const ticket = await client.query('select id from support_tickets where id=$1 and source_system=$2 for update', [ticketId, system])
    if (!ticket.rowCount) return { kind: 'missing' as const }
    const existing = (await client.query<{ id: string; content_sha256: string }>(
      'select id,content_sha256 from support_ticket_attachments where ticket_id=$1 and content_sha256 is not null', [ticketId],
    )).rows[0]
    if (existing) return existing.content_sha256 === hash
      ? { kind: 'replayed' as const, id: existing.id }
      : { kind: 'conflict' as const }

    const key = `${ticketId.toLowerCase()}.image`
    const { root, path } = storagePath(key)
    const temp = `${path}.${randomUUID()}.tmp`
    await mkdir(root, { recursive: true, mode: 0o700 })
    try {
      await writeFile(temp, image.bytes, { flag: 'wx', mode: 0o600, flush: true })
      await rename(temp, path)
    } finally {
      await rm(temp, { force: true })
    }
    // Keep the final name recoverable if the SQL transaction fails after publishing the file.
    // A retry without committed metadata replaces it atomically under the ticket lock.
    const attachment = (await client.query<{ id: string }>(`
      insert into support_ticket_attachments(ticket_id, original_name, media_type, byte_size, private_object_key, content_sha256)
      values($1,$2,$3,$4,$5,$6) returning id
    `, [ticketId, image.name, image.mediaType, image.bytes.length, key, hash])).rows[0]
    await client.query('update support_tickets set updated_at=now() where id=$1', [ticketId])
    await recordSupportEvent(client, ticketId, null, 'updated', { attachmentId: attachment.id, sourceSystem: system })
    return { kind: 'created' as const, id: attachment.id }
  })
}

export async function loadSupportImage(ticketId: string) {
  const attachment = (await query<{ private_object_key: string; media_type: string; content_sha256: string }>(`
    select private_object_key,media_type,content_sha256 from support_ticket_attachments
    where ticket_id=$1 and content_sha256 is not null`, [ticketId])).rows[0]
  if (!attachment) return null
  const { path } = storagePath(attachment.private_object_key)
  const bytes = await readFile(path).catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'ENOENT') return null
    throw error
  })
  if (!bytes || bytes.length > imageLimit || detectSupportImage(bytes) !== attachment.media_type
      || createHash('sha256').update(bytes).digest('hex') !== attachment.content_sha256) return null
  return { bytes, mediaType: attachment.media_type }
}
