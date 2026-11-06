export const verticalNames = ['Gestão de Pessoas', 'Estratégia', 'Processos', 'Financeiro'] as const
export type VerticalName = (typeof verticalNames)[number]

export type VerticalTheme = {
  name: VerticalName
  color: string
  foreground: string
  soft: string
  border: string
}

const themes: Record<VerticalName, Omit<VerticalTheme, 'name'>> = {
  'Gestão de Pessoas': { color: '#ff5b80', foreground: '#ffffff', soft: '#fff0f4', border: '#ffc2d0' },
  Estratégia: { color: '#042558', foreground: '#ffffff', soft: '#edf2f9', border: '#aebed6' },
  Processos: { color: '#f3b700', foreground: '#172033', soft: '#fff8dc', border: '#f3d878' },
  Financeiro: { color: '#00a78b', foreground: '#ffffff', soft: '#e7f8f5', border: '#83d4c6' },
}

export function normalizeVertical(value: string): VerticalName | null {
  const normalized = value.trim().toLocaleLowerCase('pt-BR')
  if (normalized === 'pessoas' || normalized === 'gestão de pessoas') return 'Gestão de Pessoas'
  if (normalized === 'estratégia' || normalized === 'gestão estratégica') return 'Estratégia'
  if (normalized === 'processos') return 'Processos'
  if (normalized === 'financeiro') return 'Financeiro'
  return null
}

export function verticalTheme(value: string): VerticalTheme {
  const name = normalizeVertical(value) ?? 'Processos'
  return { name, ...themes[name] }
}
