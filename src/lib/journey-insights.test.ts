import { describe, expect, it } from 'vitest'
import { journeyAttentionPoints, resolveJourneyService } from './journey-insights'
import type { PortfolioServiceRecord } from './domain.types'

const services: PortfolioServiceRecord[] = [{
  id: '00000000-0000-0000-0000-000000000001', code: 'FIN-03', name: 'BPO Financeiro', vertical: 'Financeiro', role: null,
  description: '', notes: null, status: 'active', products: [],
}]

describe('journeyAttentionPoints', () => {
  it('prioriza necessidades estruturadas e preserva o código do catálogo', () => {
    const points = journeyAttentionPoints({ priorities: [{ need: 'Delegar rotinas financeiras', interpretation: 'A operação está sobrecarregada.', serviceCode: 'FIN-03', serviceName: 'BPO Financeiro' }] })
    expect(points[0]).toMatchObject({ need: 'Delegar rotinas financeiras', serviceCode: 'FIN-03' })
    expect(resolveJourneyService(points[0], services)?.id).toBe(services[0].id)
  })

  it('usa o resumo comercial quando não há prioridades', () => {
    const points = journeyAttentionPoints({ commercialSummary: [{ need: 'Definir direção', scenario: 'Faltam prioridades claras.', solution: 'Planejamento Estratégico' }] })
    expect(points[0]).toMatchObject({ need: 'Definir direção', perception: 'Faltam prioridades claras.', serviceName: 'Planejamento Estratégico' })
  })
})
