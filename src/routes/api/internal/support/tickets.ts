import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { authenticateSupportSystem, createSupportTicket, readSupportPayload, SupportPayloadTooLarge } from '../../../../lib/support.server'

export const Route = createFileRoute('/api/internal/support/tickets')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const system = authenticateSupportSystem(request.headers.get('authorization'))
        if (!system) return Response.json({ error: 'unauthorized' }, { status: 401 })
        const key = z.uuid().safeParse(request.headers.get('idempotency-key'))
        if (!key.success) return Response.json({ error: 'invalid_idempotency_key' }, { status: 400 })
        if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
          return Response.json({ error: 'unsupported_media_type' }, { status: 415 })
        }
        const parsed = await readSupportPayload(request).catch((error: unknown) =>
          error instanceof SupportPayloadTooLarge ? 'too_large' as const : null)
        if (parsed === 'too_large') return Response.json({ error: 'payload_too_large' }, { status: 413 })
        if (!parsed?.success) return Response.json({ error: 'invalid_request' }, { status: 400 })
        const result = await createSupportTicket(system, key.data, parsed.data)
        if (result.kind === 'conflict') return Response.json({ error: 'idempotency_conflict' }, { status: 409 })
        return Response.json({ id: result.id, replayed: result.kind === 'replayed' }, { status: result.kind === 'created' ? 201 : 200 })
      },
    },
  },
})
