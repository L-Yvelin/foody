import { describe, expect, it } from 'vitest'
import { FOODS, FOOD_CATEGORIES, FOOD_TABLE } from '../data/foods.generated'
import { foodById, nutrientAmount, richestFirst, searchFoods } from './catalog'
import { sourceUrl, type Portion } from './food'
import { NUTRIENT_KEYS } from './nutrients'

interface FoodFile {
  category: string
  foods: { id: string; ciqualCode?: number; name: string; portions: (number | Portion)[] }[]
}

const FOOD_FILES = Object.entries(
  import.meta.glob<FoodFile>('../../data/foods/*.json', { eager: true, import: 'default' }),
)
  .sort(([first], [second]) => first.localeCompare(second))
  .map(([, file]) => file)

describe('food data', () => {
  it('has unique ids, names and Ciqual codes', () => {
    expect(new Set(FOODS.map((food) => food.id)).size).toBe(FOODS.length)
    expect(new Set(FOODS.map((food) => food.name)).size).toBe(FOODS.length)
    const codes = FOODS.flatMap(({ source }) => (source.kind === 'ciqual' ? [source.code] : []))
    expect(new Set(codes).size).toBe(codes.length)
  })

  it('is the import of the committed data files', () => {
    expect(FOOD_CATEGORIES).toEqual(FOOD_FILES.map((file) => file.category))
    expect(
      FOODS.map(({ id, source, name, category, portions }) => ({
        id,
        code: source.kind === 'ciqual' ? source.code : undefined,
        name,
        category,
        portions,
      })),
    ).toEqual(
      FOOD_FILES.flatMap((file) =>
        file.foods.map((entry) => ({
          id: entry.id,
          code: entry.ciqualCode,
          name: entry.name,
          category: file.category,
          portions: entry.portions.map((portion) => (typeof portion === 'number' ? { grams: portion } : portion)),
        })),
      ),
    )
    expect(FOOD_TABLE.doi).toBe('10.57745/RDMHWY')
  })

  it('keeps the identifiers that saved meals already reference', () => {
    for (const id of ['lentilles-corail-seches', 'tofu-nature', 'riz-complet-cuit', 'sel-iode', 'huile-de-colza']) {
      expect(foodById(id)).toBeDefined()
    }
  })

  it('lists three kinds of lentils and split peas, dry and cooked', () => {
    for (const legume of ['lentilles-vertes', 'lentilles-blondes', 'lentilles-corail']) {
      expect(foodById(`${legume}-seches`)).toBeDefined()
      expect(foodById(`${legume}-cuites`)).toBeDefined()
    }
    expect(foodById('pois-casses-secs')).toBeDefined()
    expect(foodById('pois-casses-cuits')).toBeDefined()
  })

  it('gives every food a known category, every nutrient key and positive portions', () => {
    for (const food of FOODS) {
      expect(FOOD_CATEGORIES).toContain(food.category)
      expect(Object.keys(food.per100g).sort()).toEqual([...NUTRIENT_KEYS].sort())
      expect(Object.values(food.per100g).every((value) => value === null || value >= 0)).toBe(true)
      expect(food.per100g.energy).not.toBeNull()
      expect(food.portions.length).toBeGreaterThan(0)
      expect(food.portions.every((portion) => portion.grams > 0)).toBe(true)
      expect(sourceUrl(food.source)).toMatch(/^https:\/\//)
    }
  })

  it('computes a recipe by diluting its ingredients in the finished weight', () => {
    const lentils = foodById('lentilles-corail-seches')
    const tofu = foodById('tofu-de-lentilles-corail')
    expect(tofu?.source).toMatchObject({
      kind: 'recipe',
      ingredients: [{ foodId: 'lentilles-corail-seches', grams: 141 }],
      yieldGrams: 907,
    })
    for (const nutrient of NUTRIENT_KEYS) {
      const dry = lentils?.per100g[nutrient] ?? null
      const diluted = tofu?.per100g[nutrient] ?? null
      if (dry === null) expect(diluted).toBeNull()
      else expect(diluted).toBeCloseTo((dry * 141) / 907, 2)
      expect(tofu?.qualifiers[nutrient]).toBe(lentils?.qualifiers[nutrient])
    }
  })

  it('builds a recipe on a food taken outside Ciqual', () => {
    const beans = foodById('haricots-noirs-secs')
    const tofu = foodById('tofu-de-haricots-noirs')
    expect(beans?.source.kind).toBe('custom')
    expect(tofu?.per100g.protein).toBeCloseTo(((beans?.per100g.protein ?? 0) * 140) / 908, 2)
    expect(tofu?.per100g.iodine).toBeNull()
  })

  it('cites a source for every food outside Ciqual', () => {
    const outside = FOODS.filter((food) => food.source.kind !== 'ciqual')
    expect(outside.length).toBeGreaterThan(0)
    for (const { source } of outside) {
      if (source.kind === 'ciqual') continue
      expect(source.label).not.toBe('')
      expect(source.url).toMatch(/^https:\/\//)
    }
    expect(foodById('edamame-cuit')?.source).toMatchObject({
      kind: 'custom',
      url: 'https://fdc.nal.usda.gov/food-details/168411/nutrients',
    })
  })

  it('only qualifies values that are present', () => {
    for (const food of FOODS) {
      for (const nutrient of Object.keys(food.qualifiers)) {
        expect(food.per100g[nutrient as keyof typeof food.per100g]).not.toBeNull()
      }
    }
  })

  it('stores a value below the quantification limit as that limit', () => {
    const carrots = foodById('carottes')
    expect(carrots?.qualifiers.epaDha).toBe('belowLimit')
    expect(carrots?.per100g.epaDha).toBe(300)
  })

  it('expresses vitamin A in retinol equivalents at 6 µg of β-carotene per µg', () => {
    expect(foodById('carottes')?.per100g.vitaminA).toBe(2200)
  })
})

describe('catalog', () => {
  it('finds foods by id', () => {
    expect(foodById('tempeh')?.source).toMatchObject({ kind: 'ciqual', code: 20917, name: 'Tempeh' })
    expect(foodById('steak')).toBeUndefined()
  })

  it('searches without regard to case or accents', () => {
    expect(searchFoods('EPINARDS').map((food) => food.id)).toEqual([
      'epinards-cuits',
      'epinards-crus',
    ])
  })

  it('filters by category', () => {
    expect(searchFoods('', 'Fruits').length).toBeGreaterThan(20)
    expect(searchFoods('tofu', 'Légumineuses')).toEqual([])
    expect(searchFoods('soja', 'Fruits')).toEqual([])
  })
})

describe('richestFirst', () => {
  it('ranks foods by their content per 100 g, unknown values last', () => {
    const ranked = richestFirst(FOODS, 'iron', 'per100g')
    const amounts = ranked.map((food) => food.per100g.iron)
    const known = amounts.filter((amount) => amount !== null)
    expect(known).toEqual([...known].sort((first, second) => second - first))
    expect(amounts.slice(known.length).every((amount) => amount === null)).toBe(true)
    expect(ranked).toHaveLength(FOODS.length)
  })

  it('can rank by what the usual portion brings', () => {
    const ranked = richestFirst(FOODS, 'protein', 'usualPortion')
    const amounts = ranked.map((food) => nutrientAmount(food, 'protein', 'usualPortion') ?? -1)
    expect(amounts).toEqual([...amounts].sort((first, second) => second - first))
    const tofu = foodById('tofu-nature')
    if (!tofu) throw new Error('tofu-nature is missing')
    expect(nutrientAmount(tofu, 'protein', 'usualPortion')).toBeCloseTo(
      ((tofu.per100g.protein ?? 0) * (tofu.portions[1]?.grams ?? 0)) / 100,
    )
  })
})
