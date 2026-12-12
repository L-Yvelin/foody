import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { NUTRIENT_ORDER } from './nutrients.mjs'
import { foodsDirectory, retiredFoodsFile } from './paths.mjs'

const FILE_KEYS = ['category', 'foods']
const COMMON_KEYS = ['id', 'number', 'name', 'portions']
const ORIGIN_KEYS = ['ciqualCode', 'recipe', 'custom']
const PORTION_KEYS = ['label', 'grams']
const RECIPE_KEYS = ['ingredients', 'yieldGrams', 'source', 'url']
const INGREDIENT_KEYS = ['food', 'grams']
const CUSTOM_KEYS = ['source', 'url', 'per100g']
const RETIRED_KEYS = ['id', 'number']
const ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

const isRecord = (value) => typeof value === 'object' && value !== null && !Array.isArray(value)
const isPositive = (value) => typeof value === 'number' && Number.isFinite(value) && value > 0
const isAmount = (value) => typeof value === 'number' && Number.isFinite(value) && value >= 0
const isText = (value) => typeof value === 'string' && value.trim() !== '' && value === value.trim()
const isWebAddress = (value) => typeof value === 'string' && /^https:\/\/\S+$/.test(value)
const unknownKeys = (record, known) => Object.keys(record).filter((key) => !known.includes(key))

function portionProblem(portion) {
  if (isPositive(portion)) return null
  if (!isRecord(portion)) return 'une portion est un nombre de grammes ou { "label", "grams" }'
  const extra = unknownKeys(portion, PORTION_KEYS)
  if (extra.length > 0) return `clé de portion inconnue : ${extra.join(', ')}`
  if (!isText(portion.label)) return 'le libellé d’une portion doit être un texte non vide'
  if (!isPositive(portion.grams)) return 'les grammes d’une portion doivent être un nombre positif'
  return null
}

function portionProblems(portions) {
  if (!Array.isArray(portions) || portions.length === 0) return ['il faut au moins une portion']
  const problems = portions.map(portionProblem).filter(Boolean)
  if (problems.length > 0) return problems
  const grams = portions.map((portion) => (isRecord(portion) ? portion.grams : portion))
  return grams.some((weight, index) => index > 0 && weight <= grams[index - 1])
    ? ['les portions doivent être rangées de la plus petite à la plus grande']
    : []
}

function citationProblems(record, what) {
  const problems = []
  if (!isText(record.source)) problems.push(`${what} : "source" doit nommer la source`)
  if (!isWebAddress(record.url)) problems.push(`${what} : "url" doit être une adresse https`)
  return problems
}

function recipeProblems(recipe) {
  if (!isRecord(recipe)) return ['"recipe" doit être un objet']
  const problems = citationProblems(recipe, 'recette')
  const extra = unknownKeys(recipe, RECIPE_KEYS)
  if (extra.length > 0) problems.push(`clé de recette inconnue : ${extra.join(', ')}`)
  if (!isPositive(recipe.yieldGrams)) problems.push('"yieldGrams" doit être le poids fini, en grammes')
  if (!Array.isArray(recipe.ingredients) || recipe.ingredients.length === 0) {
    problems.push('une recette a au moins un ingrédient')
  } else if (
    !recipe.ingredients.every(
      (ingredient) =>
        isRecord(ingredient) &&
        unknownKeys(ingredient, INGREDIENT_KEYS).length === 0 &&
        isText(ingredient.food) &&
        isPositive(ingredient.grams),
    )
  ) {
    problems.push('un ingrédient s’écrit { "food": identifiant, "grams": poids }')
  }
  return problems
}

function customProblems(custom) {
  if (!isRecord(custom)) return ['"custom" doit être un objet']
  const problems = citationProblems(custom, 'aliment hors Ciqual')
  const extra = unknownKeys(custom, CUSTOM_KEYS)
  if (extra.length > 0) problems.push(`clé inconnue dans "custom" : ${extra.join(', ')}`)
  if (!isRecord(custom.per100g)) return [...problems, '"per100g" doit lister les valeurs pour 100 g']
  const unknownNutrients = unknownKeys(custom.per100g, NUTRIENT_ORDER)
  if (unknownNutrients.length > 0) problems.push(`nutriment inconnu : ${unknownNutrients.join(', ')}`)
  if (!Object.values(custom.per100g).every(isAmount)) {
    problems.push('les valeurs pour 100 g sont des nombres positifs ou nuls ; omettre une valeur inconnue')
  }
  if (!isAmount(custom.per100g.energy)) problems.push('"per100g" doit donner au moins l’énergie')
  return problems
}

function originProblems(food) {
  const origins = ORIGIN_KEYS.filter((key) => key in food)
  if (origins.length !== 1) return [`il faut exactement une origine parmi ${ORIGIN_KEYS.join(', ')}`]
  if ('recipe' in food) return recipeProblems(food.recipe)
  if ('custom' in food) return customProblems(food.custom)
  return Number.isInteger(food.ciqualCode) ? [] : ['ciqualCode doit être un nombre entier']
}

function foodProblems(food) {
  if (!isRecord(food)) return ['chaque aliment doit être un objet']
  const problems = []
  const extra = unknownKeys(food, [...COMMON_KEYS, ...ORIGIN_KEYS])
  if (extra.length > 0) problems.push(`clé inconnue : ${extra.join(', ')}`)
  if (typeof food.id !== 'string' || !ID_PATTERN.test(food.id)) {
    problems.push('l’identifiant doit être en minuscules sans accents, séparé par des tirets')
  }
  if (!Number.isInteger(food.number) || food.number < 1) {
    problems.push('"number" doit être un entier positif, jamais porté par un autre aliment')
  }
  if (!isText(food.name)) problems.push('le nom doit être un texte non vide')
  return [...problems, ...portionProblems(food.portions), ...originProblems(food)]
}

function origin(food) {
  if ('recipe' in food) return { kind: 'recipe', recipe: food.recipe }
  if ('custom' in food) return { kind: 'custom', custom: food.custom }
  return { kind: 'ciqual', ciqualCode: food.ciqualCode }
}

function readFile(fileName) {
  try {
    return JSON.parse(readFileSync(resolve(foodsDirectory, fileName), 'utf8'))
  } catch (error) {
    throw new Error(`data/foods/${fileName} : JSON invalide (${error.message})`)
  }
}

function readRetiredFoods(problems) {
  const report = (problem) => problems.push(`data/retired-foods.json : ${problem}`)
  let retired
  try {
    retired = JSON.parse(readFileSync(retiredFoodsFile, 'utf8'))
  } catch (error) {
    report(`JSON invalide (${error.message})`)
    return []
  }
  if (!Array.isArray(retired)) {
    report('le fichier doit être une liste de { "id", "number" }')
    return []
  }
  return retired.filter((food) => {
    const isValid =
      isRecord(food) &&
      unknownKeys(food, RETIRED_KEYS).length === 0 &&
      typeof food.id === 'string' &&
      ID_PATTERN.test(food.id) &&
      Number.isInteger(food.number) &&
      food.number > 0
    if (!isValid) report('chaque aliment retiré s’écrit { "id": identifiant, "number": numéro }')
    return isValid
  })
}

export function foodFileNames() {
  return readdirSync(foodsDirectory)
    .filter((name) => name.endsWith('.json'))
    .sort()
}

export function readSelection() {
  const problems = []
  const categories = []
  const entries = []
  const firstUse = { id: new Map(), number: new Map(), ciqualCode: new Map(), name: new Map() }
  const retired = readRetiredFoods(problems)
  for (const food of retired) {
    firstUse.id.set(food.id, 'un aliment retiré (data/retired-foods.json)')
    firstUse.number.set(food.number, 'un aliment retiré (data/retired-foods.json)')
  }
  for (const fileName of foodFileNames()) {
    const report = (problem) => problems.push(`data/foods/${fileName} : ${problem}`)
    const file = readFile(fileName)
    if (!isRecord(file) || !isText(file.category) || !Array.isArray(file.foods)) {
      report('le fichier doit contenir "category" (texte) et "foods" (liste)')
      continue
    }
    const extra = unknownKeys(file, FILE_KEYS)
    if (extra.length > 0) report(`clé inconnue : ${extra.join(', ')}`)
    if (categories.includes(file.category)) report(`catégorie déjà utilisée : ${file.category}`)
    categories.push(file.category)
    file.foods.forEach((food, index) => {
      const label = isRecord(food) && typeof food.id === 'string' ? food.id : `aliment n° ${index + 1}`
      const found = foodProblems(food)
      found.forEach((problem) => report(`${label} : ${problem}`))
      if (found.length > 0) return
      for (const [key, seen] of Object.entries(firstUse)) {
        if (!(key in food)) continue
        const previous = seen.get(food[key])
        if (previous) report(`${label} : ${key} « ${food[key]} » déjà utilisé par ${previous}`)
        else seen.set(food[key], `${food.id} (${fileName})`)
      }
      entries.push({
        id: food.id,
        number: food.number,
        name: food.name,
        category: file.category,
        portions: food.portions.map((portion) =>
          isRecord(portion) ? { label: portion.label, grams: portion.grams } : { grams: portion },
        ),
        fileName,
        ...origin(food),
      })
    })
  }
  const nextNumber = Math.max(0, ...firstUse.number.keys()) + 1
  return { categories, entries, problems, nextNumber }
}
