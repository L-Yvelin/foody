import { KCAL_PER_GRAM, dailyGoals, type GoalMeasure, type NutrientGoal } from './goals'
import { mealNutrition, type MealItem, type MealNutrition, type MissingData } from './meal'
import type { NutrientAmounts, NutrientKey } from './nutrients'
import type { CoverableNutrient, Settings } from './settings'
import type { GoalReference } from './sources'
import { scaleTarget, type Target } from './target'

export interface NutrientResult {
  nutrient: NutrientKey
  measure: GoalMeasure
  actual: number
  target: Target
  reference: GoalReference
  missingFoodIds: string[]
  coveredElsewhere: boolean
  adequacy: number | null
  moderation: number | null
  score: number
}

export interface MealAssessment {
  totals: NutrientAmounts
  missing: MissingData
  energyTargetKcal: number
  nutrients: NutrientResult[]
  adequacy: number
  moderation: number
  score: number
}

export function mealEnergyTarget(settings: Settings): number {
  return settings.dailyEnergyKcal / settings.mealDivisor
}

export function adequacyRatio(actual: number, minimum: number): number {
  if (minimum <= 0) return 1
  return Math.min(actual / minimum, 1)
}

export function moderationRatio(actual: number, maximum: number): number {
  if (maximum <= 0) return actual > 0 ? 0 : 1
  return actual <= maximum ? 1 : Math.max(0, 1 - (actual - maximum) / maximum)
}

function energyShareOf(nutrient: NutrientKey, amounts: NutrientAmounts): number {
  if (!amounts.energy) return 0
  return ((amounts[nutrient] * (KCAL_PER_GRAM[nutrient] ?? 0)) / amounts.energy) * 100
}

function measured(goal: NutrientGoal, amounts: NutrientAmounts): number {
  return goal.measure === 'energyShare'
    ? energyShareOf(goal.nutrient, amounts)
    : amounts[goal.nutrient]
}

function mealTarget(goal: NutrientGoal, settings: Settings): Target {
  return goal.measure === 'energyShare'
    ? goal.target
    : scaleTarget(goal.target, 1 / settings.mealDivisor)
}

function isCoveredElsewhere(goal: NutrientGoal, settings: Settings): boolean {
  return (
    goal.target.kind === 'atLeast' &&
    settings.coveredNutrients.includes(goal.nutrient as CoverableNutrient)
  )
}

function assessGoal(
  goal: NutrientGoal,
  nutrition: MealNutrition,
  settings: Settings,
): NutrientResult {
  const target = mealTarget(goal, settings)
  const lowEstimate = measured(goal, nutrition.quantified)
  const highEstimate = measured(goal, nutrition.upperBound)
  const coveredElsewhere = isCoveredElsewhere(goal, settings)
  const shared = {
    nutrient: goal.nutrient,
    measure: goal.measure,
    target,
    reference: goal.reference,
    missingFoodIds: nutrition.missing[goal.nutrient] ?? [],
    coveredElsewhere,
  }
  switch (target.kind) {
    case 'atLeast': {
      const adequacy = coveredElsewhere ? null : adequacyRatio(lowEstimate, target.amount)
      return { ...shared, actual: lowEstimate, adequacy, moderation: null, score: adequacy ?? 1 }
    }
    case 'atMost': {
      const moderation = moderationRatio(highEstimate, target.amount)
      return { ...shared, actual: highEstimate, adequacy: null, moderation, score: moderation }
    }
    case 'between': {
      const adequacy = adequacyRatio(lowEstimate, target.min)
      const moderation = moderationRatio(highEstimate, target.max)
      return {
        ...shared,
        actual: lowEstimate,
        adequacy,
        moderation,
        score: Math.min(adequacy, moderation),
      }
    }
  }
}

function mean(values: readonly (number | null)[]): number {
  const present = values.filter((value) => value !== null)
  if (present.length === 0) return 1
  return present.reduce((sum, value) => sum + value, 0) / present.length
}

export function assessMeal(items: readonly MealItem[], settings: Settings): MealAssessment {
  const nutrition = mealNutrition(items)
  const nutrients = dailyGoals(settings).map((goal) => assessGoal(goal, nutrition, settings))
  const adequacy = mean(nutrients.map((result) => result.adequacy))
  const moderation = mean(nutrients.map((result) => result.moderation))
  return {
    totals: nutrition.quantified,
    missing: nutrition.missing,
    energyTargetKcal: mealEnergyTarget(settings),
    nutrients,
    adequacy,
    moderation,
    score: adequacy * moderation * 100,
  }
}

export type ScoreTone = 'good' | 'fair' | 'poor'

export function scoreTone(percent: number): ScoreTone {
  if (percent >= 80) return 'good'
  return percent >= 60 ? 'fair' : 'poor'
}
