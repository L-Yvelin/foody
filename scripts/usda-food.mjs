import { readFileSync } from 'node:fs'

const API = 'https://api.nal.usda.gov/fdc/v1/food'
const PAGE = 'https://fdc.nal.usda.gov/food-details'
const NUTRIENT_IDS = {
  energy: 1008,
  protein: 1003,
  carbohydrateByDifference: 1005,
  sugars: 2000,
  fiber: 1079,
  fat: 1004,
  saturatedFat: 1258,
  linoleicAcid: 1316,
  undifferentiatedLinoleicAcid: 1269,
  alphaLinolenicAcid: 1404,
  undifferentiatedLinolenicAcid: 1270,
  sodium: 1093,
  calcium: 1087,
  iron: 1089,
  magnesium: 1090,
  potassium: 1092,
  zinc: 1095,
  retinol: 1105,
  vitaminARetinolActivityEquivalents: 1106,
  vitaminAInternationalUnits: 1104,
  folate: 1190,
  vitaminC: 1162,
  vitaminK1: 1185,
  vitaminB12: 1178,
  vitaminD: 1114,
  selenium: 1103,
  epa: 1278,
  dha: 1272,
}
const SALT_PER_SODIUM = 2.5
const MILLIGRAMS_PER_GRAM = 1000
const RETINOL_EQUIVALENTS_PER_PROVITAMIN_ACTIVITY_EQUIVALENT = 2

const [reference, filePath] = process.argv.slice(2)
const fdcId = Number(reference)
if (!Number.isInteger(fdcId)) {
  console.error('Usage : npm run usda:food -- <identifiant FDC> [réponse JSON déjà enregistrée]')
  process.exit(1)
}

async function fetchFood() {
  const key = process.env.FDC_API_KEY ?? 'DEMO_KEY'
  const response = await fetch(`${API}/${fdcId}?api_key=${key}`)
  if (!response.ok) {
    throw new Error(
      `FoodData Central a répondu ${response.status}. La clé DEMO_KEY est limitée à quelques requêtes par heure : définir FDC_API_KEY.`,
    )
  }
  return response.json()
}

function findFood(document) {
  const candidates = Array.isArray(document) ? document : (document.foods ?? [document])
  const food = candidates.find((candidate) => candidate.fdcId === fdcId)
  if (!food) throw new Error(`Aliment ${fdcId} absent de la réponse`)
  return food
}

const food = findFood(filePath ? JSON.parse(readFileSync(filePath, 'utf8')) : await fetchFood())
const amounts = new Map(
  food.foodNutrients.map((entry) => [
    entry.nutrientId ?? entry.nutrient?.id,
    entry.value ?? entry.amount ?? null,
  ]),
)
const amount = (name) => amounts.get(NUTRIENT_IDS[name]) ?? null
const firstKnown = (...names) => names.map(amount).find((value) => value !== null) ?? null
const whenKnown = (values, compute) => (values.includes(null) ? null : compute(...values))

function vitaminA() {
  const activityEquivalents = amount('vitaminARetinolActivityEquivalents')
  if (activityEquivalents === null) return amount('vitaminAInternationalUnits') === 0 ? 0 : null
  const retinol = amount('retinol') ?? 0
  return (
    retinol +
    (activityEquivalents - retinol) * RETINOL_EQUIVALENTS_PER_PROVITAMIN_ACTIVITY_EQUIVALENT
  )
}

const per100g = {
  energy: amount('energy'),
  protein: amount('protein'),
  carbs: whenKnown([amount('carbohydrateByDifference'), amount('fiber')], (total, fiber) =>
    Math.max(0, total - fiber),
  ),
  sugars: amount('sugars'),
  fiber: amount('fiber'),
  fat: amount('fat'),
  saturatedFat: amount('saturatedFat'),
  linoleicAcid: firstKnown('linoleicAcid', 'undifferentiatedLinoleicAcid'),
  alphaLinolenicAcid: firstKnown('alphaLinolenicAcid', 'undifferentiatedLinolenicAcid'),
  salt: whenKnown([amount('sodium')], (sodium) => (sodium * SALT_PER_SODIUM) / MILLIGRAMS_PER_GRAM),
  calcium: amount('calcium'),
  iron: amount('iron'),
  magnesium: amount('magnesium'),
  potassium: amount('potassium'),
  zinc: amount('zinc'),
  vitaminA: vitaminA(),
  folate: amount('folate'),
  vitaminC: amount('vitaminC'),
  vitaminK1: amount('vitaminK1'),
  vitaminB12: amount('vitaminB12'),
  vitaminD: amount('vitaminD'),
  selenium: amount('selenium'),
  epaDha: whenKnown([amount('epa'), amount('dha')], (epa, dha) => (epa + dha) * MILLIGRAMS_PER_GRAM),
}
const known = Object.fromEntries(
  Object.entries(per100g)
    .filter(([, value]) => value !== null)
    .map(([nutrient, value]) => [nutrient, Number(value.toPrecision(6))]),
)

console.log(
  JSON.stringify({
    id: 'a-completer',
    name: food.description,
    portions: [50, 100, 150],
    custom: {
      source: `USDA FoodData Central, ${food.dataType} : « ${food.description} » (FDC ${fdcId})`,
      url: `${PAGE}/${fdcId}/nutrients`,
      per100g: known,
    },
  }),
)
