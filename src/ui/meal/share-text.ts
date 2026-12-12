import { foodById } from '../../domain/catalog'
import type { MealItem } from '../../domain/meal'
import type { MealAssessment } from '../../domain/scoring'
import { formatDecimal, formatNumber } from '../../format'

export const DEFAULT_SHARED_MEAL_NAME = 'Mon repas'

interface SharedMeal {
  name: string
  items: readonly MealItem[]
  assessment: MealAssessment
  siteUrl: string
}

export function mealShareText({ name, items, assessment, siteUrl }: SharedMeal): string {
  const title = name.trim() || DEFAULT_SHARED_MEAL_NAME
  const ingredients = items
    .filter((item) => item.grams > 0)
    .map((item) => `- ${foodById(item.foodId)?.name ?? item.foodId} : ${formatDecimal(item.grams)} g`)
  return [
    `${title} : ${Math.round(assessment.score)}/100 sur Foody`,
    `${formatNumber(assessment.totals.energy)} kcal · ${formatNumber(assessment.totals.protein)} g de protéines`,
    '',
    ...ingredients,
    '',
    siteUrl,
  ].join('\n')
}
