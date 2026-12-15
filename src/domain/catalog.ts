import { usualPortion, type Food } from './food'
import type { NutrientKey } from './nutrients'
import { FOODS } from '../data/foods.generated'

const FOODS_BY_ID = new Map(FOODS.map((food) => [food.id, food]))

export function foodById(id: string): Food | undefined {
  return FOODS_BY_ID.get(id)
}

function searchKey(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
}

export function searchFoods(query: string, category = ''): Food[] {
  const key = searchKey(query)
  return FOODS.filter(
    (food) => (!category || food.category === category) && searchKey(food.name).includes(key),
  )
}

export type AmountBasis = 'per100g' | 'usualPortion'

export function nutrientAmount(food: Food, nutrient: NutrientKey, basis: AmountBasis): number | null {
  const value = food.per100g[nutrient]
  if (value === null || basis === 'per100g') return value
  return (value * usualPortion(food).grams) / 100
}

export function richestFirst(
  foods: readonly Food[],
  nutrient: NutrientKey,
  basis: AmountBasis,
): Food[] {
  const amountOf = (food: Food): number => nutrientAmount(food, nutrient, basis) ?? -1
  return [...foods].sort((first, second) => amountOf(second) - amountOf(first))
}
