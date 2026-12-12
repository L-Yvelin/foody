import { missingNutrients, nutrientCells } from './ciqual/nutrients.mjs'
import { readSelection } from './ciqual/selection.mjs'
import { loadTable } from './ciqual/workbook.mjs'

const searchKey = (text) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()

const words = process.argv.slice(2).map(searchKey)
if (words.length === 0) {
  console.error('Usage : npm run ciqual:search -- <mot> [autre mot…]')
  process.exit(1)
}

const { rows, cell } = await loadTable()
const selectedIds = new Map(
  readSelection()
    .entries.filter((entry) => entry.kind === 'ciqual')
    .map((entry) => [entry.ciqualCode, entry.id]),
)
const matches = rows
  .filter((row) => {
    const name = searchKey(cell(row, 'alim_nom_fr') ?? '')
    return words.every((word) => name.includes(word))
  })
  .map((row) => {
    const cells = nutrientCells(row, cell)
    return {
      code: Number(cell(row, 'alim_code')),
      name: cell(row, 'alim_nom_fr'),
      energy: cells.energy.value,
      missing: missingNutrients(cells),
    }
  })
  .sort((a, b) => a.missing.length - b.missing.length || a.name.localeCompare(b.name, 'fr'))

if (matches.length === 0) console.log('Aucun aliment trouvé dans la table Ciqual.')
for (const match of matches) {
  const selected = selectedIds.get(match.code)
  const status = selected
    ? `déjà dans data/foods (${selected})`
    : match.energy === null
      ? 'énergie absente, non importable'
      : `${match.missing.length} valeur(s) absente(s)${match.missing.length > 0 ? ` : ${match.missing.join(', ')}` : ''}`
  console.log(`${String(match.code).padStart(5)}  ${match.name}\n       ${status}`)
}
