const COLUMNS = {
  energy: 'Energie, Règlement UE N° 1169 2011 (kcal 100 g)',
  protein: 'Protéines, N x 6.25 (g 100 g)',
  carbs: 'Glucides (g 100 g)',
  sugars: 'Sucres (g 100 g)',
  fiber: 'Fibres alimentaires (g 100 g)',
  fat: 'Lipides (g 100 g)',
  saturatedFat: 'AG saturés (g 100 g)',
  linoleicAcid: 'AG 18:2 9c,12c (n-6), linoléique (g 100 g)',
  alphaLinolenicAcid: 'AG 18:3 c9,c12,c15 (n-3), alpha-linolénique (g 100 g)',
  salt: 'Sel chlorure de sodium (g 100 g)',
  calcium: 'Calcium (mg 100 g)',
  iron: 'Fer (mg 100 g)',
  magnesium: 'Magnésium (mg 100 g)',
  potassium: 'Potassium (mg 100 g)',
  zinc: 'Zinc (mg 100 g)',
  vitaminC: 'Vitamine C (mg 100 g)',
  vitaminK1: 'Vitamine K1 (µg 100 g)',
  vitaminB12: 'Vitamine B12 (µg 100 g)',
  vitaminD: 'Vitamine D (µg 100 g)',
  iodine: 'Iode (µg 100 g)',
  selenium: 'Sélénium (µg 100 g)',
}

const FOLATE_COLUMNS = [
  'Vitamine B9 ou Folates totaux, équivalents folates alimentaires, DFE (µg 100 g)',
  'Vitamine B9 ou Folates totaux (µg 100 g)',
  'Folates intrinsèques (µg 100 g)',
]
const LONG_CHAIN_OMEGA_3_COLUMNS = [
  'AG 20:5 5c,8c,11c,14c,17c (n-3) EPA (g 100 g)',
  'AG 22:6 4c,7c,10c,13c,16c,19c (n-3) DHA (g 100 g)',
]
const MILLIGRAMS_PER_GRAM = 1000
const RETINOL_COLUMN = 'Rétinol (µg 100 g)'
const BETA_CAROTENE_COLUMN = 'Beta-Carotène (µg 100 g)'
const BETA_CAROTENE_PER_RETINOL_EQUIVALENT = 6

export const NUTRIENT_ORDER = [
  'energy',
  'protein',
  'carbs',
  'sugars',
  'fiber',
  'fat',
  'saturatedFat',
  'linoleicAcid',
  'alphaLinolenicAcid',
  'salt',
  'calcium',
  'iron',
  'magnesium',
  'potassium',
  'zinc',
  'vitaminA',
  'folate',
  'vitaminC',
  'vitaminK1',
  'vitaminB12',
  'vitaminD',
  'iodine',
  'selenium',
  'epaDha',
]

function parseValue(cell) {
  if (cell === undefined || cell === '' || cell === '-') return { value: null }
  if (cell === 'traces') return { value: 0, qualifier: 'traces' }
  const number = (text) => Number(text.replace(',', '.'))
  const belowLimit = cell.match(/^<\s*(\d+(?:[.,]\d+)?)$/)
  if (belowLimit) return { value: number(belowLimit[1]), qualifier: 'belowLimit' }
  if (/^\d+(?:[.,]\d+)?$/.test(cell)) return { value: number(cell) }
  throw new Error(`Valeur Ciqual non reconnue : « ${cell} »`)
}

function vitaminA(retinolCell, betaCaroteneCell) {
  const betaCarotene = parseValue(betaCaroteneCell)
  if (betaCarotene.value === null) return { value: null }
  const retinol = parseValue(retinolCell)
  const measuredRetinol = retinol.qualifier ? 0 : (retinol.value ?? 0)
  return {
    value: measuredRetinol + betaCarotene.value / BETA_CAROTENE_PER_RETINOL_EQUIVALENT,
    qualifier: betaCarotene.qualifier,
  }
}

function longChainOmega3(cells) {
  const parts = cells.map(parseValue)
  if (parts.some(({ value }) => value === null)) return { value: null }
  return {
    value: parts.reduce((sum, { value }) => sum + value, 0) * MILLIGRAMS_PER_GRAM,
    qualifier: parts.map(({ qualifier }) => qualifier).find(Boolean),
  }
}

export function nutrientCells(row, cell) {
  const cells = Object.fromEntries(
    Object.entries(COLUMNS).map(([nutrient, name]) => [nutrient, parseValue(cell(row, name))]),
  )
  cells.folate =
    FOLATE_COLUMNS.map((name) => parseValue(cell(row, name))).find(({ value }) => value !== null) ??
    { value: null }
  cells.epaDha = longChainOmega3(LONG_CHAIN_OMEGA_3_COLUMNS.map((name) => cell(row, name)))
  cells.vitaminA = vitaminA(cell(row, RETINOL_COLUMN), cell(row, BETA_CAROTENE_COLUMN))
  return cells
}

export function missingNutrients(cells) {
  return NUTRIENT_ORDER.filter((nutrient) => cells[nutrient].value === null)
}
