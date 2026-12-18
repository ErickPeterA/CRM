import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { loadSupportImage, readSupportImage, saveSupportImage } from '../../../../lib/support-attachments.server'
import { authenticateSupportSystem, supportUser, SupportPayloadTooLarge } from '../../../../lib/support.server'

export const Route = createFileRoute('/api/internal/support/tickets_/$ticketId/attachment')({
  server: {
    handlers: {
      POST: async ({ request, params }) => {
        const system = authenticateSupportSystem(request.headers.get('authorization'))
        if (!system) return Response.json({ error: 'unauthorized' }, { status: 401 })
        const id = z.uuid().safeParse(params.ticketId)
        if (!id.success) return Response.json({ error: 'not_found' }, { status: 404 })
        const image = await readSupportImage(request).catch((error: unknown) => error instanceof SupportPayloadTooLarge
          ? { error: 'payload_too_large', status: 413 } as const
          : { error: 'invalid_multipart', status: 400 } as const)
        if ('error' in image) return Response.json({ error: image.error }, { status: image.status })
        const result = await saveSupportImage(id.data, system, image)
        if (result.kind === 'missing') return Response.json({ error: 'not_found' }, { status: 404 })
        if (result.kind === 'conflict') return Response.json({ error: 'attachment_already_exists' }, { status: 409 })
        return Response.json({ id: result.id, replayed: result.kind === 'replayed' }, { status: result.kind === 'created' ? 201 : 200 })
      },
      GET: async ({ request, params }) => {
        const headers = { 'Cache-Control': 'private, no-store' }
        if (!await supportUser()) return Response.json({ error: 'forbidden' }, { status: 403, headers })
        const id = z.uuid().safeParse(params.ticketId)
        const image = id.success ? await loadSupportImage(id.data) : null
        if (!image) return Response.json({ error: 'not_found' }, { status: 404, headers })
        const download = new URL(request.url).searchParams.get('download') === '1'
        const extension = image.mediaType === 'image/jpeg' ? 'jpg' : image.mediaType.split('/')[1]
        return new Response(Uint8Array.from(image.bytes), { headers: {
          ...headers,
          'Content-Type': image.mediaType,
          'Content-Disposition': `${download ? 'attachment' : 'inline'}; filename="imagem-chamado.${extension}"`,
          'X-Content-Type-Options': 'nosniff',
          'Content-Security-Policy': "default-src 'none'; sandbox",
        } })
      },
    },
  },
})
