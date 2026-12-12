import { mostUsedFoodIds, type FoodUsage } from './meal'

export const STARTER_FOOD_IDS = [
  'riz-complet-cuit',
  'pates-blanches-cuites',
  'lentilles-vertes-cuites',
  'pois-chiches-cuits-conserve',
  'tofu-nature',
  'brocoli-cuit',
] as const

export interface FoodShortcuts {
  foodIds: string[]
  chosenCount: number
}

export function foodShortcuts(
  usage: FoodUsage,
  excludedFoodIds: ReadonlySet<string>,
  limit: number,
): FoodShortcuts {
  const chosen = mostUsedFoodIds(usage)
    .filter((foodId) => !excludedFoodIds.has(foodId))
    .slice(0, limit)
  const starters = STARTER_FOOD_IDS.filter(
    (foodId) => !excludedFoodIds.has(foodId) && !chosen.includes(foodId),
  )
  return { foodIds: [...chosen, ...starters].slice(0, limit), chosenCount: chosen.length }
}
