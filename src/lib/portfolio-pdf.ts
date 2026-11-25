import { GlobalWorkerOptions, getDocument } from 'pdfjs-dist'

GlobalWorkerOptions.workerSrc = new URL(
  '../../node_modules/pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url,
).toString()

export type PortfolioProduct = {
  code: string
  name: string
  relation: string
  dependency: string
  description: string
  standaloneSale: string
  scope: string[]
  deliverables: string[]
  conclusionCriteria: string
  prospectingQuestions: string[]
}

export type PortfolioService = {
  code: string
  name: string
  vertical: string
  role: string
  description: string
  notes: string
  products: PortfolioProduct[]
}

export type PortfolioAnalysis = {
  pageCount: number
  services: PortfolioService[]
  warnings: string[]
}

type PdfTextItem = { text: string; x: number; y: number; page: number }

const servicePattern = /^(PES|EST|PRO|FIN)-(\d{2})\s+-\s+(.+)$/
const productPattern = /^(PES|EST|PRO|FIN)-\d{2}-P\d{2}$/
const verticals: Record<string, string> = {
  'GEST\u00c3O DE PESSOAS': 'Gest\u00e3o de Pessoas',
  'ESTRAT\u00c9GIA': 'Estrat\u00e9gia',
  PROCESSOS: 'Processos',
  FINANCEIRO: 'Financeiro',
}

export async function readPortfolioPdf(file: File): Promise<PortfolioAnalysis> {
  const data = new Uint8Array(await file.arrayBuffer())
  const document = await getDocument({ data }).promise
  const pages: PdfTextItem[][] = []

  for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
    const page = await document.getPage(pageNumber)
    const content = await page.getTextContent()
    pages.push(content.items.flatMap((item) => {
      if (!('str' in item) || !item.str.trim() || !('transform' in item)) return []
      return [{ text: item.str.trim(), x: item.transform[4], y: item.transform[5], page: pageNumber }]
    }))
  }

  return parsePortfolioItems(pages, document.numPages)
}

function parsePortfolioItems(pages: PdfTextItem[][], pageCount: number): PortfolioAnalysis {
  const services: PortfolioService[] = []
  let currentVertical = ''
  let currentService: PortfolioService | undefined

  for (const pageItems of pages) {
    const ordered = [...pageItems].sort((a, b) => b.y - a.y || a.x - b.x)
    const anchors = ordered.filter((item) => productPattern.test(item.text) || servicePattern.test(item.text) || (item.text === 'Código' && item.x < 90))

    for (const item of ordered) {
      if (verticals[item.text]) currentVertical = verticals[item.text]

      const serviceMatch = item.text.match(servicePattern)
      if (serviceMatch) {
        const sameLine = ordered.filter((candidate) => Math.abs(candidate.y - item.y) < 2 && candidate.x > 500)
        const below = ordered
          .filter((candidate) => candidate.x < 90 && candidate.y < item.y - 4 && candidate.y > item.y - 48)
          .sort((a, b) => b.y - a.y)
        currentService = {
          code: `${serviceMatch[1]}-${serviceMatch[2]}`,
          name: serviceMatch[3].trim(),
          vertical: currentVertical || verticalFromPrefix(serviceMatch[1]),
          role: sameLine.find((candidate) => candidate.text.startsWith('Papel:'))?.text.replace(/^Papel:\s*/, '') ?? '',
          description: below.find((candidate) => !candidate.text.startsWith('Observação de cadastro:'))?.text ?? '',
          notes: below.find((candidate) => candidate.text.startsWith('Observação de cadastro:'))?.text.replace(/^Observação de cadastro:\s*/, '') ?? '',
          products: [],
        }
        services.push(currentService)
        continue
      }

      if (!productPattern.test(item.text)) continue
      currentService = [...services].reverse().find((service) => item.text.startsWith(`${service.code}-`)) ?? currentService
      if (!currentService) continue

      const pageAnchors = anchors.sort((a, b) => b.y - a.y)
      const anchorIndex = pageAnchors.indexOf(item)
      const previousY = pageAnchors[anchorIndex - 1]?.y ?? item.y + 50
      const nextY = pageAnchors[anchorIndex + 1]?.y ?? item.y - 50
      const upper = (previousY + item.y) / 2
      const lower = (nextY + item.y) / 2
      const row = ordered.filter((candidate) => candidate.y < upper && candidate.y > lower)

      currentService.products.push({
        code: item.text,
        name: joinColumn(row, 95, 250),
        relation: joinColumn(row, 250, 350),
        dependency: joinColumn(row, 350, 520),
        description: joinColumn(row, 520, Number.POSITIVE_INFINITY),
        standaloneSale: 'Não informado',
        scope: [],
        deliverables: [],
        conclusionCriteria: '',
        prospectingQuestions: [],
      })
    }
  }

  const warnings: string[] = []
  const products = services.flatMap((service) => service.products)
  if (!services.length) warnings.push('Nenhum Servi\u00e7o foi identificado. Confira se o PDF segue o modelo do Cadastro Mestre.')
  if (services.some((service) => !service.products.length)) warnings.push('H\u00e1 Servi\u00e7os sem Produtos identificados.')
  if (products.some((product) => !product.name || !product.description)) warnings.push('Alguns Produtos possuem campos incompletos e precisam de revis\u00e3o.')

  return { pageCount, services, warnings }
}

function joinColumn(items: PdfTextItem[], minX: number, maxX: number) {
  return items
    .filter((item) => item.x >= minX && item.x < maxX)
    .sort((a, b) => b.y - a.y || a.x - b.x)
    .map((item) => item.text)
    .filter((text) => !['Produto', 'Rela\u00e7\u00e3o', 'Depend\u00eancia / Regra', 'Descri\u00e7\u00e3o cadastral / Observa\u00e7\u00f5es'].includes(text))
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function verticalFromPrefix(prefix: string) {
  return { PES: 'Gest\u00e3o de Pessoas', EST: 'Estrat\u00e9gia', PRO: 'Processos', FIN: 'Financeiro' }[prefix] ?? ''
}
