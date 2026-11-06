import type { JourneyDiagnosticSummary, PortfolioServiceRecord } from './domain.types'

export type JourneyAttentionPoint = {
  need: string
  perception: string
  serviceCode: string
  serviceName: string
  dimension: string
  score: number | null
}

type Value = Record<string, unknown>

export function journeyAttentionPoints(summary: JourneyDiagnosticSummary | null): JourneyAttentionPoint[] {
  if (!summary) return []
  const priorities = records(summary.priorities).map((item) => ({
    need: text(item.need),
    perception: text(item.interpretation) || strings(item.evidence).join(' '),
    serviceCode: text(item.serviceCode),
    serviceName: text(item.serviceName),
    dimension: text(item.dimension),
    score: number(item.score),
  })).filter(valid)
  if (priorities.length) return priorities

  return records(summary.commercialSummary).map((item) => ({
    need: text(item.need),
    perception: text(item.scenario),
    serviceCode: text(item.serviceCode),
    serviceName: text(item.serviceName) || text(item.solution),
    dimension: text(item.dimension),
    score: number(item.score),
  })).filter(valid)
}

export function resolveJourneyService(point: JourneyAttentionPoint, services: PortfolioServiceRecord[]) {
  const byCode = point.serviceCode && services.find((service) => service.code.toLocaleLowerCase('pt-BR') === point.serviceCode.toLocaleLowerCase('pt-BR'))
  if (byCode) return byCode
  const wanted = normalize(point.serviceName)
  return wanted ? services.find((service) => normalize(service.name) === wanted) ?? null : null
}

function records(value: unknown): Value[] { return Array.isArray(value) ? value.filter((item): item is Value => !!item && typeof item === 'object' && !Array.isArray(item)) : [] }
function strings(value: unknown): string[] { return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string' && item.trim().length > 0) : [] }
function text(value: unknown) { return typeof value === 'string' ? value.trim() : '' }
function number(value: unknown) { return typeof value === 'number' && Number.isFinite(value) ? value : null }
function valid(point: JourneyAttentionPoint) { return Boolean(point.need || point.perception || point.serviceName || point.serviceCode) }
function normalize(value: string) { return value.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR') }
