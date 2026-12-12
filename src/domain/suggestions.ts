import { FOODS } from '../data/foods.generated'
import { foodById } from './catalog'
import type { Food, Portion } from './food'
import type { MealItem } from './meal'
import type { NutrientKey } from './nutrients'
import { assessMeal, type MealAssessment, type NutrientResult } from './scoring'
import type { Settings } from './settings'

const MINIMUM_GAIN = 0.2
const MINIMUM_NUTRIENT_IMPROVEMENT = 0.01
const MAXIMUM_IMPROVED_NUTRIENTS = 3
const QUANTITY_FACTORS = [0.5, 0.75, 1.25, 1.5, 2]

export interface Suggestion {
  kind: 'add' | 'adjust'
  food: Food
  grams: number
  previousGrams: number
  itemIndex: number | null
  portion: Portion | null
  gain: number
  energyKcal: number
  improves: NutrientKey[]
}

export type GapIssue = 'low' | 'high'

export interface SuggestionGroup {
  nutrient: NutrientKey
  issue: GapIssue
  ratio: number
  suggestions: Suggestion[]
}

export interface SuggestionLimits {
  groups: number
  perGroup: number
}

const DEFAULT_LIMITS: SuggestionLimits = { groups: 3, perGroup: 3 }

interface Candidate extends Suggestion {
  mainIndex: number
}

export function roundedGrams(grams: number): number {
  if (grams >= 50) return Math.round(grams / 10) * 10
  if (grams >= 10) return Math.round(grams / 5) * 5
  if (grams >= 2) return Math.round(grams)
  return Math.round(grams * 2) / 2
}

function gapOf(result: NutrientResult): { issue: GapIssue; ratio: number } {
  const { target, actual } = result
  switch (target.kind) {
    case 'atLeast':
      return { issue: 'low', ratio: actual / target.amount }
    case 'atMost':
      return { issue: 'high', ratio: actual / target.amount }
    case 'between':
      return actual < target.min
        ? { issue: 'low', ratio: actual / target.min }
        : { issue: 'high', ratio: actual / target.max }
  }
}

function candidate(
  current: MealAssessment,
  changedItems: readonly MealItem[],
  settings: Settings,
  change: Pick<Suggestion, 'kind' | 'food' | 'grams' | 'previousGrams' | 'itemIndex'>,
): Candidate {
  const changed = assessMeal(changedItems, settings)
  const deltas = changed.nutrients.map(
    (result, index) => result.score - (current.nutrients[index]?.score ?? 0),
  )
  const improves = changed.nutrients
    .map((result, index) => ({ nutrient: result.nutrient, delta: deltas[index] ?? 0 }))
    .sort((first, second) => second.delta - first.delta)
    .slice(0, MAXIMUM_IMPROVED_NUTRIENTS)
    .filter(({ delta }) => delta > MINIMUM_NUTRIENT_IMPROVEMENT)
    .map(({ nutrient }) => nutrient)
  return {
    ...change,
    portion: change.food.portions.find((portion) => portion.grams === change.grams) ?? null,
    gain: changed.score - current.score,
    energyKcal:
      ((change.food.per100g.energy ?? 0) * (change.grams - change.previousGrams)) / 100,
    improves,
    mainIndex: deltas.reduce(
      (leader, delta, index) => (delta > (deltas[leader] ?? 0) ? index : leader),
      deltas.findIndex((delta) => delta > MINIMUM_NUTRIENT_IMPROVEMENT),
    ),
  }
}

function best(candidates: readonly Candidate[]): Candidate[] {
  const winner = candidates.reduce<Candidate | null>(
    (leader, contender) => (leader && leader.gain >= contender.gain ? leader : contender),
    null,
  )
  return winner && winner.gain > MINIMUM_GAIN ? [winner] : []
}

function additions(
  items: readonly MealItem[],
  current: MealAssessment,
  settings: Settings,
): Candidate[] {
  const present = new Set(items.map((item) => item.foodId))
  return FOODS.filter((food) => !present.has(food.id)).flatMap((food) =>
    best(
      food.portions.map(({ grams }) =>
        candidate(current, [...items, { foodId: food.id, grams }], settings, {
          kind: 'add',
          food,
          grams,
          previousGrams: 0,
          itemIndex: null,
        }),
      ),
    ),
  )
}

function adjustments(
  items: readonly MealItem[],
  current: MealAssessment,
  settings: Settings,
): Candidate[] {
  return items.flatMap((item, itemIndex) => {
    const food = foodById(item.foodId)
    if (!food || item.grams <= 0) return []
    const quantities = new Set([
      ...food.portions.map((portion) => portion.grams),
      ...QUANTITY_FACTORS.map((factor) => roundedGrams(item.grams * factor)),
    ])
    quantities.delete(item.grams)
    quantities.delete(0)
    return best(
      [...quantities].map((grams) =>
        candidate(
          current,
          items.map((other, index) => (index === itemIndex ? { ...other, grams } : other)),
          settings,
          { kind: 'adjust', food, grams, previousGrams: item.grams, itemIndex },
        ),
      ),
    )
  })
}

function keepBestOfEachCategory(ranked: readonly Candidate[]): Candidate[] {
  const categories = new Set<string>()
  return ranked.filter((entry) => {
    if (entry.kind === 'adjust') return true
    if (categories.has(entry.food.category)) return false
    categories.add(entry.food.category)
    return true
  })
}

function toSuggestion({ mainIndex: _mainIndex, ...suggestion }: Candidate): Suggestion {
  return suggestion
}

export function suggestImprovements(
  items: readonly MealItem[],
  settings: Settings,
  limits: SuggestionLimits = DEFAULT_LIMITS,
): SuggestionGroup[] {
  if (items.length === 0) return []
  const current = assessMeal(items, settings)
  const ranked = [
    ...adjustments(items, current, settings),
    ...additions(items, current, settings),
  ].sort((first, second) => second.gain - first.gain)
  return current.nutrients
    .flatMap((result, index): SuggestionGroup[] => {
      const helpful = keepBestOfEachCategory(
        ranked.filter((entry) => entry.mainIndex === index),
      ).slice(0, limits.perGroup)
      if (helpful.length === 0) return []
      return [{ nutrient: result.nutrient, ...gapOf(result), suggestions: helpful.map(toSuggestion) }]
    })
    .sort((first, second) => (second.suggestions[0]?.gain ?? 0) - (first.suggestions[0]?.gain ?? 0))
    .slice(0, limits.groups)
}
