import fs from 'node:fs'

const [input, output] = process.argv.slice(2)
if (!input || !output) throw new Error('Usage: node tools/parse_portfolio_doc.mjs input.txt output.json')

const lines = fs.readFileSync(input, 'utf8').split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
const servicePattern = /^([A-Z]{3}-\d{2}) - (.+)$/
const productPattern = /^([A-Z]{3}-\d{2}-P\d{2}) - (.+)$/
const verticals = new Set(['GESTÃO DE PESSOAS', 'PROCESSOS', 'ESTRATÉGIA', 'FINANCEIRO'])
const services = []
let vertical = ''
let service = null
let product = null
let section = ''

function valueAfter(line, label) { return line.slice(label.length).trim() }
function pushBullet(target, line) { if (line.startsWith('• ')) target.push(line.slice(2).trim()) }

for (const line of lines) {
  if (line === '5. Próxima camada de parametrização') break
  if (verticals.has(line)) { vertical = line; service = null; product = null; section = ''; continue }

  const productMatch = line.match(productPattern)
  if (productMatch) {
    if (!service) throw new Error(`Product without service: ${line}`)
    product = {
      code: productMatch[1], name: productMatch[2], relation: '', standalone_sale: '',
      dependency: '', description: '', scope: [], deliverables: [], conclusion_criteria: '', questions: [],
    }
    service.products.push(product)
    section = ''
    continue
  }

  const serviceMatch = line.match(servicePattern)
  if (serviceMatch) {
    service = { code: serviceMatch[1], name: serviceMatch[2], vertical, role: '', description: '', notes: '', products: [] }
    services.push(service)
    product = null
    section = ''
    continue
  }

  if (!service) continue
  if (!product) {
    if (line.startsWith('Papel no portfólio:')) service.role = valueAfter(line, 'Papel no portfólio:')
    else if (line.startsWith('Descrição do Serviço:')) service.description = valueAfter(line, 'Descrição do Serviço:')
    else if (line.startsWith('Regras gerais / observações:')) service.notes = valueAfter(line, 'Regras gerais / observações:')
    continue
  }

  if (line.startsWith('Relação com o Serviço:')) product.relation = valueAfter(line, 'Relação com o Serviço:')
  else if (line.startsWith('Venda isolada:')) product.standalone_sale = valueAfter(line, 'Venda isolada:')
  else if (line.startsWith('Dependência / pré-requisito:')) product.dependency = valueAfter(line, 'Dependência / pré-requisito:')
  else if (line.startsWith('O que é:')) product.description = valueAfter(line, 'O que é:')
  else if (line === 'Escopo - o que será feito') section = 'scope'
  else if (line === 'Entregáveis') section = 'deliverables'
  else if (line.startsWith('Critério de conclusão proposto:')) { product.conclusion_criteria = valueAfter(line, 'Critério de conclusão proposto:'); section = '' }
  else if (line === 'Perguntas da prospecção / dimensionamento') section = 'questions'
  else if (section === 'scope') pushBullet(product.scope, line)
  else if (section === 'deliverables') pushBullet(product.deliverables, line)
  else if (section === 'questions') pushBullet(product.questions, line)
}

const result = { version: '0.1', services }
fs.writeFileSync(output, `${JSON.stringify(result, null, 2)}\n`, 'utf8')
const products = services.flatMap((item) => item.products)
const incomplete = products.filter((item) => !item.relation || !item.standalone_sale || !item.description || !item.scope.length || !item.deliverables.length || !item.conclusion_criteria || !item.questions.length)
console.log(JSON.stringify({ verticals: [...new Set(services.map((item) => item.vertical))], services: services.length, products: products.length, incomplete: incomplete.map((item) => item.code) }, null, 2))
