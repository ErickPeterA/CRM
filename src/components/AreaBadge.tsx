import type { OpportunityRecord } from '../lib/domain.types'
import { areaLabel } from '../lib/opportunity-area'
import { verticalTheme } from '../lib/vertical-theme'

export function AreaBadge({ area }: { area: OpportunityRecord['area'] }) {
  const theme = verticalTheme(area)
  return <span style={{ backgroundColor: theme.color, color: theme.foreground }} className="inline-flex whitespace-nowrap rounded-md px-2.5 py-1 text-[10px] font-bold uppercase tracking-[.35px]">{areaLabel(area)}</span>
}
