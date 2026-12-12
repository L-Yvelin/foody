import { FOODS } from '../data/foods.generated'
import { usualPortion, type Food, type Portion } from './food'
import type { MealItem } from './meal'
import type { NutrientKey } from './nutrients'
import { assessMeal } from './scoring'
import type { Settings } from './settings'

const MINIMUM_GAIN = 0.05
const MINIMUM_NUTRIENT_IMPROVEMENT = 0.01
const MAXIMUM_IMPROVED_NUTRIENTS = 3

export interface Suggestion {
  food: Food
  portion: Portion
  gain: number
  energyKcal: number
  improves: NutrientKey[]
}

export function suggestAdditions(
  items: readonly MealItem[],
  settings: Settings,
  limit = 5,
): Suggestion[] {
  if (items.length === 0) return []
  const current = assessMeal(items, settings)
  const present = new Set(items.map((item) => item.foodId))
  return FOODS.filter((food) => !present.has(food.id))
    .map((food): Suggestion => {
      const portion = usualPortion(food)
      const candidate = assessMeal([...items, { foodId: food.id, grams: portion.grams }], settings)
      const improves = candidate.nutrients
        .map((result, index) => ({
          nutrient: result.nutrient,
          delta: result.score - (current.nutrients[index]?.score ?? 0),
        }))
        .sort((a, b) => b.delta - a.delta)
        .slice(0, MAXIMUM_IMPROVED_NUTRIENTS)
        .filter(({ delta }) => delta > MINIMUM_NUTRIENT_IMPROVEMENT)
        .map(({ nutrient }) => nutrient)
      return {
        food,
        portion,
        gain: candidate.score - current.score,
        energyKcal: ((food.per100g.energy ?? 0) * portion.grams) / 100,
        improves,
      }
    })
    .filter((suggestion) => suggestion.gain > MINIMUM_GAIN)
    .sort((a, b) => b.gain - a.gain)
    .filter(
      (suggestion, index, ranked) =>
        ranked.findIndex((other) => other.food.category === suggestion.food.category) === index,
    )
    .slice(0, limit)
}
