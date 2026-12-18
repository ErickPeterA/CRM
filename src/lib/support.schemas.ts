import { z } from 'zod'

export const supportPermission = 'module.suporte'
export const supportStatuses = { open: 'Aberto', review: 'Em análise', waiting: 'Aguardando retorno', resolved: 'Resolvido' } as const
export const supportPriorities = { low: 'Baixa', normal: 'Normal', high: 'Alta', urgent: 'Urgente' } as const
export const supportTypes = { problem: 'Problema', question: 'Dúvida', improvement: 'Melhoria' } as const
export const sourceSystemSchema = z.string().regex(/^[a-z][a-z0-9_-]{1,63}$/)
const status = z.enum(['open', 'review', 'waiting', 'resolved'])
const priority = z.enum(['low', 'normal', 'high', 'urgent'])
export const supportCreate = z.strictObject({
  requesterName: z.string().trim().min(2).max(160),
  requesterEmail: z.string().trim().toLowerCase().pipe(z.email().max(254)),
  subject: z.string().trim().min(3).max(200),
  description: z.string().trim().min(3).max(10_000),
  type: z.enum(['problem', 'question', 'improvement']),
  priority: priority.default('normal'),
  projectId: z.string().trim().min(1).max(160).optional(),
  projectName: z.string().trim().min(1).max(200).optional(),
  sourceTab: z.string().trim().min(1).max(160).optional(),
  sourceUrl: z.url({ protocol: /^https?$/ }).max(2048).refine(value => {
    const url = new URL(value)
    return !url.username && !url.password
  }).optional(),
})
export const supportFilters = z.object({
  system: sourceSystemSchema.optional(), status: status.optional(), priority: priority.optional(),
  page: z.number().int().min(1).max(100_000).default(1),
})
export const supportUpdate = z.object({ id: z.uuid(), status, assignedTo: z.uuid().nullable() })
export const supportMessage = z.object({
  id: z.uuid(), kind: z.enum(['comment', 'reply']), body: z.string().trim().min(1).max(10_000),
})
