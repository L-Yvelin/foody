import { foodById } from './catalog'
import { NUTRIENT_KEYS, emptyNutrientAmounts, type NutrientAmounts, type NutrientKey } from './nutrients'

export interface MealItem {
  foodId: string
  grams: number
}

export interface SavedMeal {
  id: string
  name: string
  savedAt: string
  items: MealItem[]
}

export type MissingData = Partial<Record<NutrientKey, string[]>>

export interface MealNutrition {
  quantified: NutrientAmounts
  upperBound: NutrientAmounts
  missing: MissingData
}

export const MISSING_DATA_MINIMUM_WEIGHT_SHARE = 0.02

export function mealNutrition(items: readonly MealItem[]): MealNutrition {
  const quantified = emptyNutrientAmounts()
  const upperBound = emptyNutrientAmounts()
  const missing: MissingData = {}
  const mealGrams = items.reduce((sum, item) => sum + Math.max(0, item.grams), 0)
  for (const item of items) {
    const food = foodById(item.foodId)
    if (!food || item.grams <= 0) continue
    const isMaterial = item.grams / mealGrams >= MISSING_DATA_MINIMUM_WEIGHT_SHARE
    for (const key of NUTRIENT_KEYS) {
      const value = food.per100g[key]
      if (value === null) {
        const foods = (missing[key] ??= [])
        if (isMaterial && !foods.includes(food.id)) foods.push(food.id)
        continue
      }
      const amount = (value * item.grams) / 100
      upperBound[key] += amount
      if (food.qualifiers[key] !== 'belowLimit') quantified[key] += amount
    }
  }
  for (const key of NUTRIENT_KEYS) {
    if (missing[key]?.length === 0) delete missing[key]
  }
  return { quantified, upperBound, missing }
}
