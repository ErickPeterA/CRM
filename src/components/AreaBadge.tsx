import type { OpportunityRecord } from '../lib/domain.types'
import { areaLabel } from '../lib/opportunity-area'

const areaStyles: Record<OpportunityRecord['area'], string> = {
  Financeiro: 'bg-[#00a78b] text-white',
  Processos: 'bg-[#f3b700] text-[#172033]',
  Pessoas: 'bg-[#ff5b80] text-white',
  Estratégia: 'bg-[#042558] text-white',
}

export function AreaBadge({ area }: { area: OpportunityRecord['area'] }) {
  return <span className={`inline-flex whitespace-nowrap rounded-md px-2.5 py-1 text-[10px] font-bold uppercase tracking-[.35px] ${areaStyles[area]}`}>{areaLabel(area)}</span>
}
