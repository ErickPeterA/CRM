import { createFileRoute, redirect } from '@tanstack/react-router'

export const Route = createFileRoute('/crm_/construtor')({
  beforeLoad: () => { throw redirect({ to: '/crm/propostas' }) },
})
