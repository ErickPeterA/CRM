import { createFileRoute, redirect } from '@tanstack/react-router'
import { ProcessShell } from '../../components/ProcessShell'
import { TemplateLibrary } from '../../components/TemplateLibrary'
import { listPortfolioServices } from '../../lib/process-portfolio.functions'

export const Route = createFileRoute('/processos/templates-execucao')({
  beforeLoad: ({ context }) => { if (!context.user) throw redirect({ to: '/login' }) },
  loader: () => listPortfolioServices(),
  component: ExecutionTemplates,
})

function ExecutionTemplates() { const services = Route.useLoaderData(); return <ProcessShell title="Templates de execução" eyebrow="PROCESSOS · BIBLIOTECA DE TEMPLATES"><TemplateLibrary services={services} mode="execution" /></ProcessShell> }
