import { foodById } from './catalog'
import { NUTRIENT_KEYS, emptyNutrientAmounts, type NutrientAmounts, type NutrientKey } from './nutrients'

export const COURSES = {
  main: 'Plat',
  dessert: 'Dessert',
} as const

export type Course = keyof typeof COURSES

export interface MealItem {
  foodId: string
  grams: number
  course?: Course
}

export function itemCourse(item: MealItem): Course {
  return item.course ?? 'main'
}

export function hasDessert(items: readonly MealItem[]): boolean {
  return items.some((item) => itemCourse(item) === 'dessert')
}

export interface SavedMeal {
  id: string
  name: string
  savedAt: string
  items: MealItem[]
}

export type FoodUsage = Record<string, number>

export function withFoodUse(usage: FoodUsage, foodId: string): FoodUsage {
  return { ...usage, [foodId]: (usage[foodId] ?? 0) + 1 }
}

export function usageOfItems(items: readonly MealItem[]): FoodUsage {
  return items.reduce<FoodUsage>((usage, item) => withFoodUse(usage, item.foodId), {})
}

export function mostUsedFoodIds(usage: FoodUsage): string[] {
  return Object.entries(usage)
    .sort(([, first], [, second]) => second - first)
    .map(([foodId]) => foodId)
}

export function itemShares(items: readonly MealItem[], index: number): NutrientAmounts {
  const shares = emptyNutrientAmounts()
  const own = items[index]
  if (!own) return shares
  for (const key of NUTRIENT_KEYS) {
    const amountOf = (item: MealItem): number =>
      ((foodById(item.foodId)?.per100g[key] ?? 0) * Math.max(0, item.grams)) / 100
    const total = items.reduce((sum, item) => sum + amountOf(item), 0)
    shares[key] = total > 0 ? amountOf(own) / total : 0
  }
  return shares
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
