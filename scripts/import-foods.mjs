import { writeFileSync } from 'node:fs'
import { nutrientCells, NUTRIENT_ORDER } from './ciqual/nutrients.mjs'
import { generatedFile } from './ciqual/paths.mjs'
import { readSelection } from './ciqual/selection.mjs'
import { loadTable, TABLE } from './ciqual/workbook.mjs'

const GRAMS_PER_REFERENCE_PORTION = 100
const SPARSE_FOOD_MISSING_VALUES = 4

const rounded = (value) => (value === null ? null : Number(value.toPrecision(6)))
const where = (entry) => `data/foods/${entry.fileName} : ${entry.id}`
const common = (entry) => ({
  id: entry.id,
  number: entry.number,
  name: entry.name,
  category: entry.category,
})

function ciqualFood(entry, table, problems) {
  const row = table.rowsByCode.get(entry.ciqualCode)
  if (!row) {
    problems.push(`${where(entry)} : code Ciqual ${entry.ciqualCode} absent de la table`)
    return null
  }
  const cells = nutrientCells(row, table.cell)
  const sourceName = table.cell(row, 'alim_nom_fr')
  if (cells.energy.value === null) {
    problems.push(`${where(entry)} : la table ne donne pas l’énergie de « ${sourceName} »`)
    return null
  }
  const qualifiers = {}
  for (const nutrient of NUTRIENT_ORDER) {
    if (cells[nutrient].qualifier) qualifiers[nutrient] = cells[nutrient].qualifier
  }
  return {
    ...common(entry),
    source: {
      kind: 'ciqual',
      code: entry.ciqualCode,
      name: sourceName,
      group: table.cell(row, 'alim_grp_nom_fr'),
    },
    per100g: Object.fromEntries(
      NUTRIENT_ORDER.map((nutrient) => [nutrient, rounded(cells[nutrient].value)]),
    ),
    qualifiers,
    portions: entry.portions,
  }
}

function customFood(entry) {
  const { source, url, per100g } = entry.custom
  return {
    ...common(entry),
    source: { kind: 'custom', label: source, url },
    per100g: Object.fromEntries(
      NUTRIENT_ORDER.map((nutrient) => [nutrient, per100g[nutrient] ?? null]),
    ),
    qualifiers: {},
    portions: entry.portions,
  }
}

function recipeNutrient(nutrient, parts, yieldGrams) {
  if (parts.some(({ food }) => food.per100g[nutrient] === null)) return { value: null }
  const perHundredGrams = (amount) => (amount / yieldGrams) * GRAMS_PER_REFERENCE_PORTION
  const amount = ({ food, grams }) => (food.per100g[nutrient] * grams) / GRAMS_PER_REFERENCE_PORTION
  const belowLimit = parts.filter(({ food }) => food.qualifiers[nutrient] === 'belowLimit')
  const measured = parts.filter(({ food }) => food.qualifiers[nutrient] !== 'belowLimit')
  const measuredAmount = measured.reduce((sum, part) => sum + amount(part), 0)
  if (measuredAmount === 0 && belowLimit.length > 0) {
    return {
      value: perHundredGrams(belowLimit.reduce((sum, part) => sum + amount(part), 0)),
      qualifier: 'belowLimit',
    }
  }
  const onlyTraces =
    measuredAmount === 0 && measured.some(({ food }) => food.qualifiers[nutrient] === 'traces')
  return { value: perHundredGrams(measuredAmount), qualifier: onlyTraces ? 'traces' : undefined }
}

function recipeFood(entry, baseFoods, problems) {
  const { ingredients, yieldGrams, source, url } = entry.recipe
  const parts = []
  for (const ingredient of ingredients) {
    const food = baseFoods.get(ingredient.food)
    if (food) parts.push({ food, grams: ingredient.grams })
    else {
      problems.push(
        `${where(entry)} : l’ingrédient « ${ingredient.food} » n’est pas un aliment Ciqual ou hors Ciqual de data/foods`,
      )
    }
  }
  if (parts.length < ingredients.length) return null
  const per100g = {}
  const qualifiers = {}
  for (const nutrient of NUTRIENT_ORDER) {
    const { value, qualifier } = recipeNutrient(nutrient, parts, yieldGrams)
    per100g[nutrient] = rounded(value)
    if (qualifier) qualifiers[nutrient] = qualifier
  }
  return {
    ...common(entry),
    source: {
      kind: 'recipe',
      ingredients: ingredients.map(({ food, grams }) => ({ foodId: food, grams })),
      yieldGrams,
      label: source,
      url,
    },
    per100g,
    qualifiers,
    portions: entry.portions,
  }
}

function fail(problems) {
  console.error(`${problems.length} problème(s) dans data/foods :`)
  for (const problem of problems) console.error(`  - ${problem}`)
  console.error(`Prochain "number" libre : ${nextNumber}`)
  process.exit(1)
}

const { categories, entries, problems, nextNumber } = readSelection()
if (problems.length > 0) fail(problems)

const table = await loadTable(process.argv[2])
const baseFoods = new Map()
for (const entry of entries) {
  if (entry.kind === 'recipe') continue
  const food = entry.kind === 'ciqual' ? ciqualFood(entry, table, problems) : customFood(entry)
  if (food) baseFoods.set(entry.id, food)
}
if (problems.length > 0) fail(problems)

const foods = entries
  .map((entry) =>
    entry.kind === 'recipe' ? recipeFood(entry, baseFoods, problems) : baseFoods.get(entry.id),
  )
  .filter(Boolean)
if (problems.length > 0) fail(problems)

const literal = (value) => JSON.stringify(value, null, 2)
const output = `import type { Food, FoodTable } from '../domain/food'

export const FOOD_TABLE: FoodTable = ${literal({
  title: TABLE.title,
  version: TABLE.version,
  doi: TABLE.doi,
  md5: TABLE.md5,
  foodCount: table.rows.length,
})}

export const FOOD_CATEGORIES: readonly string[] = ${literal(categories)}

export const FOODS: readonly Food[] = [
${foods.map((food) => `  ${JSON.stringify(food)},`).join('\n')}
]
`
writeFileSync(generatedFile, output)

const countOf = (kind) => foods.filter((food) => food.source.kind === kind).length
console.log(
  `${foods.length} aliments dans ${categories.length} catégories : ${countOf('ciqual')} de la table Ciqual (${table.rows.length} aliments dans ${TABLE.fileName}), ${countOf('custom')} d’une autre source, ${countOf('recipe')} recettes calculées`,
)
console.log(`Prochain "number" libre : ${nextNumber}`)
const sparse = foods
  .map((food) => ({
    food,
    missing: NUTRIENT_ORDER.filter((nutrient) => food.per100g[nutrient] === null),
  }))
  .filter(({ missing }) => missing.length > SPARSE_FOOD_MISSING_VALUES)
if (sparse.length > 0) {
  console.log(`${sparse.length} aliments ont plus de ${SPARSE_FOOD_MISSING_VALUES} valeurs absentes :`)
  for (const { food, missing } of sparse) console.log(`  - ${food.id} : ${missing.join(', ')}`)
}
