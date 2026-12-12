import type { NutrientKey, NutrientValues } from './nutrients'

export interface Portion {
  grams: number
  label?: string
}

export type ValueQualifier = 'traces' | 'belowLimit'

export interface CiqualSource {
  kind: 'ciqual'
  code: number
  name: string
  group: string
}

export interface RecipeIngredient {
  foodId: string
  grams: number
}

export interface RecipeSource {
  kind: 'recipe'
  ingredients: readonly RecipeIngredient[]
  yieldGrams: number
  label: string
  url: string
}

export interface CustomSource {
  kind: 'custom'
  label: string
  url: string
}

export type FoodSource = CiqualSource | RecipeSource | CustomSource

export interface Food {
  id: string
  number: number
  name: string
  category: string
  source: FoodSource
  per100g: NutrientValues
  qualifiers: Partial<Record<NutrientKey, ValueQualifier>>
  portions: readonly Portion[]
}

export interface FoodTable {
  title: string
  version: string
  doi: string
  md5: string
  foodCount: number
}

export function portionLabel(portion: Portion): string {
  return portion.label ?? `${portion.grams} g`
}

export function usualPortion(food: Food): Portion {
  return food.portions[1] ?? food.portions[0] ?? { grams: 100 }
}

export function sourceUrl(source: FoodSource): string {
  return source.kind === 'ciqual' ? `https://ciqual.anses.fr/#/aliments/${source.code}` : source.url
}

export function foodAmounts(food: Food, grams: number): NutrientValues {
  const amounts = {} as NutrientValues
  for (const key of Object.keys(food.per100g) as NutrientKey[]) {
    const value = food.per100g[key]
    amounts[key] = value === null ? null : (value * grams) / 100
  }
  return amounts
}
