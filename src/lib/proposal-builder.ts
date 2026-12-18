export const tags = ['cliente', 'cnpj', 'responsavel', 'data_proposta', 'servicos', 'entregaveis', 'tabela_investimentos', 'valor_mensal', 'valor_implantacao', 'valor_total', 'desconto', 'prazo_contrato', 'forma_pagamento'] as const
export type Tag = typeof tags[number]
export type Block =
  | { id: string; type: 'text'; html: string }
  | { id: string; type: 'variable'; tag: Tag }
  | { id: string; type: 'image'; src: string; alt: string }
  | { id: string; type: 'break' }

export type CatalogItem = {
  id: string; name: string; category: string; description: string; scope: string
  deliverables: string[]; price: number; billing: 'monthly' | 'once'; lead: string; content: string
}
export type Template = { id: string; name: string; header: string; footer: string; blocks: Block[] }
export type Proposal = {
  id: string; name: string; template: Template; blocks: Block[]; client: string; cnpj: string
  contact: string; date: string; months: number; discount: number; payment: string
  optional: string[]; items: CatalogItem[]
}
export type Version = { date: string; proposal: Proposal }

export const catalog: CatalogItem[] = [
  { id: 'diagnostic', name: 'Diagnóstico de processos', category: 'Processos · Serviço', description: 'Mapeamento dos fluxos críticos e priorização de melhorias.', scope: 'Entrevistas, análise documental e oficinas de validação.', deliverables: ['Mapa de processos', 'Plano de melhorias'], price: 4800, billing: 'once', lead: '30 dias', content: 'A priorização será validada em reunião com os responsáveis pelos processos.' },
  { id: 'finance', name: 'Gestão financeira recorrente', category: 'Financeiro · Serviço', description: 'Acompanhamento dos indicadores e das rotinas financeiras.', scope: 'Revisão de caixa, conciliações e fechamento mensal.', deliverables: ['Painel financeiro', 'Relatório mensal'], price: 3200, billing: 'monthly', lead: '15 dias para início', content: 'Os resultados serão apresentados em uma reunião mensal.' },
  { id: 'dashboard', name: 'Painel de indicadores', category: 'Estratégia · Produto', description: 'Painel para acompanhar metas e resultados.', scope: 'Definição de KPIs e configuração das visualizações.', deliverables: ['Painel configurado', 'Guia de uso'], price: 2400, billing: 'once', lead: '20 dias', content: 'Inclui uma sessão de apresentação para a equipe.' },
]

export const reusable = [
  { id: 'kickoff', label: 'Reunião de início', text: 'O trabalho começa com uma reunião de alinhamento para definir responsáveis, cronograma e canais de comunicação.' },
  { id: 'confidential', label: 'Confidencialidade', text: 'As informações compartilhadas serão utilizadas exclusivamente para a execução do escopo acordado.' },
]

const t = (id: string, html: string): Block => ({ id, type: 'text', html })
const v = (tag: Tag): Block => ({ id: tag, type: 'variable', tag })
export const templates: Template[] = [
  { id: 'consulting', name: 'Consultoria empresarial', header: 'Resulta · Consultoria Empresarial', footer: 'Resulta Workspace', blocks: [
    t('intro', '<h1>Proposta comercial</h1><p>Apresentamos o escopo de trabalho para apoiar a evolução da sua operação.</p>'),
    v('cliente'), v('cnpj'), v('responsavel'), v('data_proposta'),
    t('scope', '<h2>Escopo do trabalho</h2>'), v('servicos'), t('outputs', '<h2>Entregáveis</h2>'), v('entregaveis'),
    { id: 'page-two', type: 'break' },
    t('investment', '<h2>Investimento e condições</h2>'), v('tabela_investimentos'), v('prazo_contrato'), v('forma_pagamento'),
  ] },
  { id: 'summary', name: 'Proposta executiva', header: 'Resulta · Propostas', footer: 'Resulta Workspace', blocks: [
    t('intro', '<h1>Proposta executiva</h1><p>Escopo e condições para aprovação.</p>'), v('cliente'), v('servicos'),
    v('valor_mensal'), v('valor_implantacao'), v('valor_total'), v('desconto'), v('prazo_contrato'), v('forma_pagamento'),
  ] },
]

export function newProposal(id: string, date: string): Proposal {
  const template = structuredClone(templates[0])
  return { id, name: 'Proposta · Aurora Saúde', template, blocks: structuredClone(template.blocks),
    client: 'Aurora Saúde', cnpj: '', contact: 'Rafael Mendes', date, months: 12, discount: 0,
    payment: 'Pagamento por transferência bancária', optional: [], items: [structuredClone(catalog[0])] }
}

export const money = (cents: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(cents / 100)
export function totals(proposal: Proposal) {
  const discount = Math.min(100, Math.max(0, proposal.discount))
  const subtotal = (billing: CatalogItem['billing']) => proposal.items.filter(item => item.billing === billing)
    .reduce((sum, item) => sum + Math.round(item.price * 100), 0)
  const monthly = Math.round(subtotal('monthly') * (1 - discount / 100))
  const once = Math.round(subtotal('once') * (1 - discount / 100))
  return { monthly, once, total: monthly * proposal.months + once }
}
