import { foodById } from '../../domain/catalog'
import { COURSES, hasDessert, itemCourse, type Course, type MealItem } from '../../domain/meal'
import type { MealAssessment } from '../../domain/scoring'
import { formatDecimal, formatNumber } from '../../format'

export const DEFAULT_SHARED_MEAL_NAME = 'Mon repas'

interface SharedMeal {
  name: string
  items: readonly MealItem[]
  assessment: MealAssessment
  siteUrl: string
}

function ingredientLine(item: MealItem): string {
  return `- ${foodById(item.foodId)?.name ?? item.foodId} : ${formatDecimal(item.grams)} g`
}

function courseLines(items: readonly MealItem[], course: Course): string[] {
  const own = items.filter((item) => itemCourse(item) === course)
  return own.length === 0 ? [] : [`${COURSES[course]} :`, ...own.map(ingredientLine)]
}

export function mealShareText({ name, items, assessment, siteUrl }: SharedMeal): string {
  const title = name.trim() || DEFAULT_SHARED_MEAL_NAME
  const served = items.filter((item) => item.grams > 0)
  const ingredients = hasDessert(served)
    ? [...courseLines(served, 'main'), '', ...courseLines(served, 'dessert')]
    : served.map(ingredientLine)
  return [
    `${title} : ${Math.round(assessment.score)}/100 sur Foody`,
    `${formatNumber(assessment.totals.energy)} kcal · ${formatNumber(assessment.totals.protein)} g de protéines`,
    '',
    ...ingredients,
    '',
    siteUrl,
  ].join('\n')
}
